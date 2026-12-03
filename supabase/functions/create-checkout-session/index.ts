import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import Stripe from "https://esm.sh/stripe@14.21.0?target=deno";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const round2 = (n: number) => Math.round(n * 100) / 100;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    // Require a signed-in caller
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) return json({ error: "Not authenticated" }, 401);
    const userClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authHeader } } });
    const { data: { user }, error: userError } = await userClient.auth.getUser();
    if (userError || !user) return json({ error: "Not authenticated" }, 401);

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const { orderId, successUrl, cancelUrl } = await req.json();
    if (!orderId || !successUrl || !cancelUrl || !UUID_RE.test(String(orderId))) {
      return json({ error: "Missing required fields: orderId, successUrl, cancelUrl" }, 400);
    }
    for (const u of [successUrl, cancelUrl]) {
      try { if (!/^https?:$/.test(new URL(u).protocol)) throw new Error(); } catch { return json({ error: "Invalid redirect URL" }, 400); }
    }

    // Load the order and verify ownership
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select("id, user_id, payment_status, discount_code, items:order_items(id, product_id, product_name, product_image, quantity, selected_finish)")
      .eq("id", orderId)
      .single();
    if (orderError || !order) return json({ error: "Order not found" }, 404);
    if (order.user_id !== user.id) return json({ error: "Not allowed" }, 403);
    if (order.payment_status === "paid") return json({ error: "Order already paid" }, 400);

    const items = (order.items ?? []) as Array<{ id: string; product_id: string; product_name: string; product_image: string | null; quantity: number; selected_finish: string | null }>;
    if (items.length === 0) return json({ error: "Order has no items" }, 400);

    // Prices always come from the product catalog, never from the request
    const productIds = [...new Set(items.map((i) => i.product_id))].filter((id) => UUID_RE.test(id));
    const { data: products } = await supabase.from("products").select("id, name, price").in("id", productIds);
    const priceMap = new Map((products ?? []).map((p) => [p.id, Number(p.price)]));

    let subtotal = 0;
    for (const item of items) {
      const price = priceMap.get(item.product_id);
      const qty = Math.floor(Number(item.quantity));
      if (price === undefined || !(price > 0) || !(qty >= 1 && qty <= 100)) {
        return json({ error: "An item in this order is no longer available" }, 400);
      }
      subtotal += price * qty;
    }
    subtotal = round2(subtotal);

    // Validate coupon server-side
    let discount = 0;
    if (order.discount_code) {
      const { data: coupon } = await supabase
        .from("coupons")
        .select("discount_type, discount_value, min_order, max_uses, used_count, active, expires_at")
        .ilike("code", order.discount_code)
        .maybeSingle();
      const valid = coupon && coupon.active &&
        (!coupon.expires_at || new Date(coupon.expires_at) > new Date()) &&
        (coupon.max_uses == null || coupon.used_count < coupon.max_uses) &&
        (coupon.min_order == null || subtotal >= Number(coupon.min_order));
      if (valid) {
        discount = coupon.discount_type === "percentage"
          ? subtotal * (Number(coupon.discount_value) / 100)
          : Number(coupon.discount_value);
        discount = round2(Math.min(Math.max(discount, 0), subtotal));
      }
    }

    const shipping = subtotal >= 100 ? 0 : 15;
    const tax = round2(subtotal * 0.08);
    const total = round2(subtotal - discount + shipping + tax);
    const ratio = subtotal > 0 ? (subtotal - discount) / subtotal : 1;

    // Get Stripe secret key from store_settings
    const { data: settingsData } = await supabase.from("store_settings").select("value").eq("key", "stripe").single();
    const stripeSettings = settingsData?.value as { enabled?: boolean; secretKey?: string } | undefined;
    if (!stripeSettings) return json({ error: "Stripe settings not configured" }, 400);
    if (!stripeSettings.enabled) return json({ error: "Stripe payments are not enabled" }, 400);
    if (!stripeSettings.secretKey) return json({ error: "Stripe secret key not configured. Please add it in Admin Settings." }, 400);

    const stripe = new Stripe(stripeSettings.secretKey, { apiVersion: "2023-10-16" });

    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = items.map((item) => ({
      price_data: {
        currency: "usd",
        product_data: {
          name: item.selected_finish ? `${item.product_name} — Finish: ${item.selected_finish}` : item.product_name,
          ...(item.product_image && /^https:\/\//.test(item.product_image) ? { images: [item.product_image] } : {}),
        },
        unit_amount: Math.round(priceMap.get(item.product_id)! * ratio * 100),
      },
      quantity: Math.floor(Number(item.quantity)),
    }));
    if (shipping > 0) lineItems.push({ price_data: { currency: "usd", product_data: { name: "Shipping" }, unit_amount: shipping * 100 }, quantity: 1 });
    if (tax > 0) lineItems.push({ price_data: { currency: "usd", product_data: { name: "Tax" }, unit_amount: Math.round(tax * 100) }, quantity: 1 });

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: lineItems,
      mode: "payment",
      success_url: `${successUrl}?order=${orderId}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: cancelUrl,
      metadata: { order_id: orderId },
    });

    // Store the session and the server-verified totals on the order
    await supabase
      .from("orders")
      .update({ stripe_checkout_session_id: session.id, subtotal, shipping, tax, total, discount_amount: discount })
      .eq("id", orderId)
      .eq("user_id", user.id);

    return json({ url: session.url, sessionId: session.id });
  } catch (error: unknown) {
    console.error("Error creating checkout session:", error);
    return json({ error: "Could not start checkout" }, 500);
  }
});

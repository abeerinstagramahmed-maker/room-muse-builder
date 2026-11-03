import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuthContext } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  product_name: string;
  product_image: string | null;
  vendor: string | null;
  quantity: number;
  unit_price: number;
  total_price: number;
  selected_color: string | null;
  selected_finish: string | null;
  commission_percent: number | null;
  commission_amount: number | null;
  created_at: string;
}

export interface Order {
  id: string;
  user_id: string | null;
  stripe_payment_intent_id: string | null;
  stripe_checkout_session_id: string | null;
  status: string;
  subtotal: number;
  shipping: number;
  tax: number;
  total: number;
  shipping_address: {
    firstName?: string;
    lastName?: string;
    address?: string;
    city?: string;
    state?: string;
    zip?: string;
    country?: string;
  } | null;
  contact_email: string | null;
  contact_phone: string | null;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
}

export function useOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const { user, isAuthenticated } = useAuthContext();
  const { toast } = useToast();

  const fetchOrders = useCallback(async () => {
    if (!isAuthenticated || !user) {
      setOrders([]);
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          items:order_items(*)
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setOrders((data as Order[]) || []);
    } catch (error: any) {
      console.error('Error fetching orders:', error);
      toast({
        title: 'Error',
        description: 'Failed to load orders',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, user, toast]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // Real-time order status updates
  useEffect(() => {
    if (!isAuthenticated || !user) return;

    const channel = supabase
      .channel('user-orders')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          setOrders(prev => prev.map(order =>
            order.id === payload.new.id ? { ...order, ...payload.new } : order
          ));
          const newStatus = (payload.new as any).status;
          if (newStatus === 'shipped' || newStatus === 'delivered') {
            toast({
              title: `Order ${newStatus}!`,
              description: `Your order has been ${newStatus}.`,
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isAuthenticated, user, toast]);

  const getOrderById = useCallback(async (orderId: string): Promise<Order | null> => {
    try {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          items:order_items(*)
        `)
        .eq('id', orderId)
        .maybeSingle();

      if (error) throw error;
      return data as Order | null;
    } catch (error: any) {
      console.error('Error fetching order:', error);
      return null;
    }
  }, []);

  const cancelOrder = useCallback(async (orderId: string): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from('orders')
        .update({ status: 'cancelled', payment_status: 'refund_pending' })
        .eq('id', orderId)
        .eq('user_id', user?.id);

      if (error) throw error;

      toast({ title: 'Order cancelled', description: 'Your order has been cancelled. A refund will be processed.' });
      await fetchOrders();
      return true;
    } catch (err: any) {
      console.error('Error cancelling order:', err);
      toast({ title: 'Error', description: 'Failed to cancel order', variant: 'destructive' });
      return false;
    }
  }, [user, toast, fetchOrders]);

  return {
    orders,
    loading,
    getOrderById,
    cancelOrder,
    refetch: fetchOrders,
  };
}

ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS selected_finish text;

COMMENT ON COLUMN public.order_items.selected_finish IS 'Finish id (src/lib/finishes.ts) chosen in the 3D Studio for this line item.';
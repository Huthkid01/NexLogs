-- 1) Stop clients from forging orders / order_items.
-- Legitimate checkout writes only via SECURITY DEFINER purchase RPCs (service_role bypasses RLS).

DROP POLICY IF EXISTS "Users can create own orders" ON public.orders;
DROP POLICY IF EXISTS "Users can insert order items for own orders" ON public.order_items;

-- Admins may still create/repair rows when needed.
DROP POLICY IF EXISTS "Admins can insert orders" ON public.orders;
CREATE POLICY "Admins can insert orders"
  ON public.orders FOR INSERT
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "Admins can insert order items" ON public.order_items;
CREATE POLICY "Admins can insert order items"
  ON public.order_items FOR INSERT
  WITH CHECK (is_admin());

COMMENT ON POLICY "Admins can insert orders" ON public.orders IS
  'Only admins (and SECURITY DEFINER purchase RPCs) may insert orders. Regular users cannot forge purchases.';
COMMENT ON POLICY "Admins can insert order items" ON public.order_items IS
  'Only admins (and SECURITY DEFINER purchase RPCs) may insert order_items. Regular users cannot forge deliveries.';

-- 2) Hide supplier cost / markup from public catalog reads.
-- Buyers only need selling price. Admin still gets full rows via admin_list_products().

REVOKE SELECT ON TABLE public.products FROM PUBLIC;
REVOKE SELECT ON TABLE public.products FROM anon;
REVOKE SELECT ON TABLE public.products FROM authenticated;
REVOKE SELECT ON TABLE public.products FROM authenticator;

GRANT SELECT (
  id,
  title,
  slug,
  description,
  platform,
  price,
  stock,
  followers,
  following,
  account_age,
  country,
  niche,
  verified,
  featured,
  category_id,
  is_active,
  created_at,
  updated_at,
  sort_order,
  preview_url,
  login_instructions,
  supplier,
  supplier_product_id
) ON TABLE public.products TO anon, authenticated, authenticator;

-- Explicitly keep inventory + cost columns off public roles.
REVOKE SELECT (product_details) ON TABLE public.products FROM anon, authenticated, authenticator;
REVOKE SELECT (supplier_cost_ngn) ON TABLE public.products FROM anon, authenticated, authenticator;
REVOKE SELECT (markup_percent_override) ON TABLE public.products FROM anon, authenticated, authenticator;

GRANT SELECT ON TABLE public.products TO service_role;

NOTIFY pgrst, 'reload schema';

-- Critical: several SECURITY DEFINER wallet RPCs still had PUBLIC/anon EXECUTE
-- (and sometimes authenticated) because earlier REVOKEs only targeted one role.
-- PUBLIC grants still let logged-in users call those functions via PostgREST.
--
-- wallet_deposit / complete_wallet_payment_intent / wallet_refund_sms_for_user
-- can mint balance. Lock minting/refund helpers to service_role only.
-- Keep buyer purchase/cancel RPCs for authenticated (they check auth.uid()).

-- 1) Direct mint / complete verified deposit (edge functions only)
REVOKE ALL ON FUNCTION public.wallet_deposit(NUMERIC, NUMERIC, TEXT, TEXT, TEXT, JSONB) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.wallet_deposit(NUMERIC, NUMERIC, TEXT, TEXT, TEXT, JSONB) FROM anon;
REVOKE ALL ON FUNCTION public.wallet_deposit(NUMERIC, NUMERIC, TEXT, TEXT, TEXT, JSONB) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.wallet_deposit(NUMERIC, NUMERIC, TEXT, TEXT, TEXT, JSONB) TO service_role;

REVOKE ALL ON FUNCTION public.complete_wallet_payment_intent(
  wallet_payment_provider, TEXT, NUMERIC, NUMERIC, TEXT, TEXT, TEXT, JSONB
) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.complete_wallet_payment_intent(
  wallet_payment_provider, TEXT, NUMERIC, NUMERIC, TEXT, TEXT, TEXT, JSONB
) FROM anon;
REVOKE ALL ON FUNCTION public.complete_wallet_payment_intent(
  wallet_payment_provider, TEXT, NUMERIC, NUMERIC, TEXT, TEXT, TEXT, JSONB
) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.complete_wallet_payment_intent(
  wallet_payment_provider, TEXT, NUMERIC, NUMERIC, TEXT, TEXT, TEXT, JSONB
) TO service_role;

-- 2) SMS / supplier wallet helpers used by edge functions
REVOKE ALL ON FUNCTION public.wallet_debit_for_sms(NUMERIC, JSONB) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.wallet_debit_for_sms(NUMERIC, JSONB) FROM anon;
REVOKE ALL ON FUNCTION public.wallet_debit_for_sms(NUMERIC, JSONB) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.wallet_debit_for_sms(NUMERIC, JSONB) TO service_role;

REVOKE ALL ON FUNCTION public.wallet_refund_sms(NUMERIC, TEXT, JSONB) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.wallet_refund_sms(NUMERIC, TEXT, JSONB) FROM anon;
REVOKE ALL ON FUNCTION public.wallet_refund_sms(NUMERIC, TEXT, JSONB) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.wallet_refund_sms(NUMERIC, TEXT, JSONB) TO service_role;

REVOKE ALL ON FUNCTION public.wallet_refund_sms_for_user(UUID, NUMERIC, TEXT, JSONB) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.wallet_refund_sms_for_user(UUID, NUMERIC, TEXT, JSONB) FROM anon;
REVOKE ALL ON FUNCTION public.wallet_refund_sms_for_user(UUID, NUMERIC, TEXT, JSONB) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.wallet_refund_sms_for_user(UUID, NUMERIC, TEXT, JSONB) TO service_role;

REVOKE ALL ON FUNCTION public.wallet_debit_for_supplier_purchase(NUMERIC, JSONB, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.wallet_debit_for_supplier_purchase(NUMERIC, JSONB, UUID) FROM anon;
REVOKE ALL ON FUNCTION public.wallet_debit_for_supplier_purchase(NUMERIC, JSONB, UUID) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.wallet_debit_for_supplier_purchase(NUMERIC, JSONB, UUID) TO service_role;

REVOKE ALL ON FUNCTION public.wallet_refund_supplier_purchase(NUMERIC, TEXT, JSONB, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.wallet_refund_supplier_purchase(NUMERIC, TEXT, JSONB, UUID) FROM anon;
REVOKE ALL ON FUNCTION public.wallet_refund_supplier_purchase(NUMERIC, TEXT, JSONB, UUID) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.wallet_refund_supplier_purchase(NUMERIC, TEXT, JSONB, UUID) TO service_role;

-- 3) Maintenance / repair / reconcile (never browser-callable)
REVOKE ALL ON FUNCTION public.reconcile_wallet_balances() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.reconcile_wallet_balances() FROM anon;
REVOKE ALL ON FUNCTION public.reconcile_wallet_balances() FROM authenticated;
GRANT EXECUTE ON FUNCTION public.reconcile_wallet_balances() TO service_role;

REVOKE ALL ON FUNCTION public.auto_refund_expired_sms_orders() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.auto_refund_expired_sms_orders() FROM anon;
REVOKE ALL ON FUNCTION public.auto_refund_expired_sms_orders() FROM authenticated;
GRANT EXECUTE ON FUNCTION public.auto_refund_expired_sms_orders() TO service_role;
GRANT EXECUTE ON FUNCTION public.auto_refund_expired_sms_orders() TO postgres;

REVOKE ALL ON FUNCTION public.repair_unrefunded_sms_orders() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.repair_unrefunded_sms_orders() FROM anon;
REVOKE ALL ON FUNCTION public.repair_unrefunded_sms_orders() FROM authenticated;
GRANT EXECUTE ON FUNCTION public.repair_unrefunded_sms_orders() TO service_role;

REVOKE ALL ON FUNCTION public.repair_duplicate_sms_refunds() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.repair_duplicate_sms_refunds() FROM anon;
REVOKE ALL ON FUNCTION public.repair_duplicate_sms_refunds() FROM authenticated;
GRANT EXECUTE ON FUNCTION public.repair_duplicate_sms_refunds() TO service_role;

REVOKE ALL ON FUNCTION public.queue_telegram_wallet_deposit_alert(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.queue_telegram_wallet_deposit_alert(UUID) FROM anon;
REVOKE ALL ON FUNCTION public.queue_telegram_wallet_deposit_alert(UUID) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.queue_telegram_wallet_deposit_alert(UUID) TO service_role;

-- 4) Admin helpers: keep authenticated (function checks is_admin), drop PUBLIC/anon
REVOKE ALL ON FUNCTION public.admin_credit_wallet(UUID, NUMERIC, TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_credit_wallet(UUID, NUMERIC, TEXT, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.admin_credit_wallet(UUID, NUMERIC, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_credit_wallet(UUID, NUMERIC, TEXT, TEXT) TO service_role;

REVOKE ALL ON FUNCTION public.admin_list_products() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_list_products() FROM anon;
GRANT EXECUTE ON FUNCTION public.admin_list_products() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_products() TO service_role;

REVOKE ALL ON FUNCTION public.clear_order_history() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.clear_order_history() FROM anon;
GRANT EXECUTE ON FUNCTION public.clear_order_history() TO authenticated;
GRANT EXECUTE ON FUNCTION public.clear_order_history() TO service_role;

REVOKE ALL ON FUNCTION public.clear_site_visits() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.clear_site_visits() FROM anon;
GRANT EXECUTE ON FUNCTION public.clear_site_visits() TO authenticated;
GRANT EXECUTE ON FUNCTION public.clear_site_visits() TO service_role;

-- 5) Buyer purchase RPCs: authenticated only (not PUBLIC/anon)
REVOKE ALL ON FUNCTION public.purchase_product_with_wallet(UUID, INT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.purchase_product_with_wallet(UUID, INT) FROM anon;
GRANT EXECUTE ON FUNCTION public.purchase_product_with_wallet(UUID, INT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.purchase_product_with_wallet(UUID, INT) TO service_role;

REVOKE ALL ON FUNCTION public.purchase_rdp_with_wallet(UUID, INT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.purchase_rdp_with_wallet(UUID, INT) FROM anon;
GRANT EXECUTE ON FUNCTION public.purchase_rdp_with_wallet(UUID, INT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.purchase_rdp_with_wallet(UUID, INT) TO service_role;

REVOKE ALL ON FUNCTION public.purchase_rdp_with_wallet_by_slug(TEXT, INT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.purchase_rdp_with_wallet_by_slug(TEXT, INT) FROM anon;
GRANT EXECUTE ON FUNCTION public.purchase_rdp_with_wallet_by_slug(TEXT, INT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.purchase_rdp_with_wallet_by_slug(TEXT, INT) TO service_role;

-- 6) User SMS cancel/refund helpers: authenticated only (functions enforce ownership)
REVOKE ALL ON FUNCTION public.cancel_sms_number_order_and_refund(UUID, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.cancel_sms_number_order_and_refund(UUID, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.cancel_sms_number_order_and_refund(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_sms_number_order_and_refund(UUID, TEXT) TO service_role;

REVOKE ALL ON FUNCTION public.refund_sms_number_order_without_code(UUID, sms_number_order_status, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.refund_sms_number_order_without_code(UUID, sms_number_order_status, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.refund_sms_number_order_without_code(UUID, sms_number_order_status, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.refund_sms_number_order_without_code(UUID, sms_number_order_status, TEXT) TO service_role;

-- 7) Defense in depth: strip table-level write grants from anon/authenticated on products.
-- RLS already blocks non-admins, but column/table grants were overly broad.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON TABLE public.products FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON TABLE public.products FROM authenticated;

-- Defense-in-depth: never credit more than the payment intent expected amount.
-- Also reject verified amounts below ~98.5% of expected (matches edge resolveCreditAmount).
-- Completes only via service_role (unchanged from 106).

CREATE OR REPLACE FUNCTION public.complete_wallet_payment_intent(
  p_provider wallet_payment_provider,
  p_reference TEXT,
  p_verified_amount_ngn NUMERIC,
  p_original_amount NUMERIC,
  p_original_currency TEXT,
  p_payment_method TEXT DEFAULT NULL,
  p_provider_charge_reference TEXT DEFAULT NULL,
  p_provider_metadata JSONB DEFAULT '{}'::jsonb
)
RETURNS UUID AS $$
DECLARE
  v_intent wallet_payment_intents%ROWTYPE;
  v_tx_id UUID;
  v_amount_ngn NUMERIC;
  v_payment_method TEXT;
  v_original_currency TEXT;
  v_min_acceptable NUMERIC;
BEGIN
  IF p_reference IS NULL OR btrim(p_reference) = '' THEN
    RAISE EXCEPTION 'Payment reference is required' USING ERRCODE = '22023';
  END IF;

  IF p_verified_amount_ngn IS NULL OR p_verified_amount_ngn <= 0 THEN
    RAISE EXCEPTION 'Verified amount must be greater than zero' USING ERRCODE = '22023';
  END IF;

  SELECT *
  INTO v_intent
  FROM wallet_payment_intents
  WHERE provider = p_provider
    AND reference = btrim(p_reference)
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'PAYMENT_INTENT_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  IF v_intent.wallet_transaction_id IS NOT NULL THEN
    RETURN v_intent.wallet_transaction_id;
  END IF;

  -- Accept tiny underpayment from providers/fees, but never credit above expected.
  v_min_acceptable := ROUND(v_intent.expected_amount_ngn * 0.985, 2);
  IF p_verified_amount_ngn + 0.01 < v_min_acceptable THEN
    RAISE EXCEPTION 'Verified amount is below the acceptable threshold for this deposit'
      USING ERRCODE = '22023';
  END IF;

  v_amount_ngn := LEAST(p_verified_amount_ngn, v_intent.expected_amount_ngn);
  IF v_amount_ngn <= 0 THEN
    RAISE EXCEPTION 'Verified amount must be greater than zero' USING ERRCODE = '22023';
  END IF;

  INSERT INTO wallets (user_id) VALUES (v_intent.user_id)
  ON CONFLICT (user_id) DO NOTHING;

  v_payment_method := COALESCE(
    NULLIF(btrim(COALESCE(p_payment_method, '')), ''),
    NULLIF(btrim(COALESCE(v_intent.payment_method, '')), ''),
    p_provider::TEXT
  );
  v_original_currency := COALESCE(NULLIF(btrim(COALESCE(p_original_currency, '')), ''), 'NGN');

  INSERT INTO wallet_transactions (user_id, ref, kind, payment_method, amount, currency, status, metadata)
  VALUES (
    v_intent.user_id,
    'DEP-' || UPPER(SUBSTRING(REPLACE(gen_random_uuid()::TEXT, '-', '') FROM 1 FOR 10)),
    'deposit',
    v_payment_method,
    v_amount_ngn,
    'NGN',
    'completed',
    jsonb_build_object(
      'tx_ref', v_intent.reference,
      'original_amount', p_original_amount,
      'original_currency', v_original_currency,
      'source', p_provider::TEXT || '_deposit',
      'verified_amount_ngn', p_verified_amount_ngn,
      'expected_amount_ngn', v_intent.expected_amount_ngn,
      'credited_amount_ngn', v_amount_ngn
    )
      || CASE
           WHEN p_provider_charge_reference IS NOT NULL AND btrim(p_provider_charge_reference) <> '' THEN
             jsonb_build_object('provider_charge_reference', btrim(p_provider_charge_reference))
           ELSE '{}'::jsonb
         END
      || COALESCE(p_provider_metadata, '{}'::jsonb)
  )
  RETURNING id INTO v_tx_id;

  UPDATE wallets
  SET balance = balance + v_amount_ngn
  WHERE user_id = v_intent.user_id;

  UPDATE wallet_payment_intents
  SET
    status = 'succeeded',
    wallet_transaction_id = v_tx_id,
    provider_charge_reference = COALESCE(
      NULLIF(btrim(COALESCE(p_provider_charge_reference, '')), ''),
      provider_charge_reference
    ),
    metadata = metadata || COALESCE(p_provider_metadata, '{}'::jsonb),
    verified_at = NOW(),
    updated_at = NOW()
  WHERE id = v_intent.id;

  INSERT INTO activity_logs (user_id, action, entity, entity_id, metadata)
  VALUES (
    v_intent.user_id,
    'wallet_deposit_completed',
    'wallet',
    v_tx_id,
    jsonb_build_object(
      'amount_ngn', v_amount_ngn,
      'provider', p_provider::TEXT,
      'reference', v_intent.reference
    )
  );

  RETURN v_tx_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public;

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

COMMENT ON FUNCTION public.complete_wallet_payment_intent(
  wallet_payment_provider, TEXT, NUMERIC, NUMERIC, TEXT, TEXT, TEXT, JSONB
) IS 'Credits a verified wallet payment intent once; credits LEAST(verified, expected) and rejects under ~98.5% of expected.';

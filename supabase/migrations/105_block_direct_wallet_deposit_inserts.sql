-- Critical: migration 075 dropped the wrong policy name, so users could still
-- INSERT fake wallet_transactions rows with kind = 'deposit'. That does not
-- credit wallets.balance, but it can spam deposit emails/Telegram alerts and
-- pollute transaction history. Deposits must only come from trusted RPCs.

DROP POLICY IF EXISTS "Users can create own deposit transactions" ON wallet_transactions;
DROP POLICY IF EXISTS "Users can insert own wallet transactions" ON wallet_transactions;

COMMENT ON TABLE wallet_transactions IS
  'Wallet ledger. Clients may SELECT own rows; INSERT/UPDATE of deposits is restricted to service_role SECURITY DEFINER RPCs and admins.';

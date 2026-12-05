-- Block Gmail-style alias abuse: same inbox via +, dots, or googlemail.com
-- Examples that must collide with user@gmail.com:
--   user+promo@gmail.com
--   u.ser@gmail.com
--   user@googlemail.com

CREATE OR REPLACE FUNCTION public.canonicalize_email(p_email TEXT)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  normalized TEXT;
  local_part TEXT;
  domain TEXT;
  at_pos INT;
BEGIN
  IF p_email IS NULL THEN
    RETURN NULL;
  END IF;

  normalized := lower(btrim(p_email));
  IF normalized = '' THEN
    RETURN NULL;
  END IF;

  at_pos := position('@' IN normalized);
  IF at_pos < 2 THEN
    RETURN normalized;
  END IF;

  local_part := left(normalized, at_pos - 1);
  domain := substring(normalized FROM at_pos + 1);

  -- Drop +tag aliases (user+anything@…)
  IF position('+' IN local_part) > 0 THEN
    local_part := split_part(local_part, '+', 1);
  END IF;

  -- Gmail ignores dots and treats googlemail.com as gmail.com
  IF domain IN ('gmail.com', 'googlemail.com') THEN
    local_part := replace(local_part, '.', '');
    domain := 'gmail.com';
  END IF;

  IF local_part = '' OR domain = '' THEN
    RETURN normalized;
  END IF;

  RETURN local_part || '@' || domain;
END;
$$;

CREATE OR REPLACE FUNCTION public.reject_email_alias_duplicate_signup()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  canonical TEXT;
BEGIN
  canonical := public.canonicalize_email(NEW.email);
  IF canonical IS NULL OR canonical = '' THEN
    RETURN NEW;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM auth.users AS existing
    WHERE existing.id IS DISTINCT FROM NEW.id
      AND public.canonicalize_email(existing.email) = canonical
  ) THEN
    RAISE EXCEPTION 'An account with this email already exists'
      USING ERRCODE = 'unique_violation';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_reject_email_alias_duplicate_signup ON auth.users;
CREATE TRIGGER trg_reject_email_alias_duplicate_signup
  BEFORE INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.reject_email_alias_duplicate_signup();

COMMENT ON FUNCTION public.canonicalize_email(TEXT) IS
  'Normalizes emails so Gmail aliases (+tag, dots, googlemail.com) map to one identity.';
COMMENT ON FUNCTION public.reject_email_alias_duplicate_signup() IS
  'Blocks signup when another auth user already owns the same canonical email identity.';

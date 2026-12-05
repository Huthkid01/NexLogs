-- Clarify / harden: +tag aliases are blocked for EVERY provider (not only Gmail).
-- Gmail/googlemail still also ignore dots and share one domain.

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

  -- All providers: drop +tag / subaddress aliases (user+anything@domain)
  IF position('+' IN local_part) > 0 THEN
    local_part := split_part(local_part, '+', 1);
  END IF;

  -- Gmail-only: dots are ignored and googlemail.com == gmail.com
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
  ) OR EXISTS (
    SELECT 1
    FROM public.profiles AS existing_profile
    WHERE existing_profile.id IS DISTINCT FROM NEW.id
      AND public.canonicalize_email(existing_profile.email) = canonical
  ) THEN
    RAISE EXCEPTION 'An account with this email already exists'
      USING ERRCODE = 'unique_violation';
  END IF;

  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION public.canonicalize_email(TEXT) IS
  'Normalizes emails for signup uniqueness: strips +aliases for all providers; Gmail also folds dots and googlemail.com.';
COMMENT ON FUNCTION public.reject_email_alias_duplicate_signup() IS
  'Blocks signup when auth.users or profiles already owns the same canonical email (any provider).';

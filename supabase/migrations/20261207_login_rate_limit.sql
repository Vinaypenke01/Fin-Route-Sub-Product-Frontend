-- ==============================================================================
-- FINROUTE MASTER DATABASE: LOGIN RATE LIMITING & ENUMERATION FIX
-- Run in the Master Supabase project SQL Editor AFTER 20261201_analytics.sql.
-- Safe to run more than once.
--
-- Fixes:
--   1. Adds per-IP failed-login throttling (hashed IP, no raw IPs stored) for
--      tenant-login and super-admin-login Edge Functions.
--   2. Updates verify_tenant_login so locked accounts return the same generic
--      'Invalid email or password.' message (prevents email enumeration).
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.master_login_attempts (
    ip_hash           TEXT NOT NULL,
    endpoint          TEXT NOT NULL,
    attempts          INT  NOT NULL DEFAULT 0 CHECK (attempts >= 0),
    window_started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    blocked_until     TIMESTAMPTZ,
    PRIMARY KEY (ip_hash, endpoint)
);

ALTER TABLE public.master_login_attempts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.master_login_attempts FROM PUBLIC, anon, authenticated;

-- Check if a hashed IP is currently blocked for an endpoint
CREATE OR REPLACE FUNCTION public.finroute_check_login_rate_limit(
    p_ip_hash TEXT,
    p_endpoint TEXT
) RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_row RECORD;
    v_retry INT := 0;
BEGIN
    SELECT * INTO v_row
    FROM public.master_login_attempts
    WHERE ip_hash = p_ip_hash AND endpoint = p_endpoint;

    IF FOUND AND v_row.blocked_until IS NOT NULL AND v_row.blocked_until > NOW() THEN
        v_retry := GREATEST(1, CEIL(EXTRACT(EPOCH FROM (v_row.blocked_until - NOW())))::INT);
        RETURN json_build_object('allowed', false, 'retry_after_seconds', v_retry);
    END IF;

    RETURN json_build_object('allowed', true, 'retry_after_seconds', 0);
END;
$$;

-- Record a failed login attempt for a hashed IP
CREATE OR REPLACE FUNCTION public.finroute_record_login_failure(
    p_ip_hash TEXT,
    p_endpoint TEXT,
    p_max_attempts INT DEFAULT 15,
    p_window_minutes INT DEFAULT 15
) RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_row RECORD;
    v_attempts INT;
    v_blocked TIMESTAMPTZ := NULL;
    v_retry INT := 0;
BEGIN
    SELECT * INTO v_row
    FROM public.master_login_attempts
    WHERE ip_hash = p_ip_hash AND endpoint = p_endpoint;

    IF NOT FOUND OR v_row.window_started_at < NOW() - make_interval(mins => p_window_minutes) THEN
        v_attempts := 1;
        INSERT INTO public.master_login_attempts (ip_hash, endpoint, attempts, window_started_at, blocked_until)
        VALUES (p_ip_hash, p_endpoint, 1, NOW(), NULL)
        ON CONFLICT (ip_hash, endpoint) DO UPDATE
        SET attempts = 1, window_started_at = NOW(), blocked_until = NULL;
    ELSE
        v_attempts := v_row.attempts + 1;
        IF v_attempts >= p_max_attempts THEN
            v_blocked := NOW() + make_interval(mins => p_window_minutes);
            v_retry := p_window_minutes * 60;
        END IF;
        UPDATE public.master_login_attempts
        SET attempts = v_attempts,
            blocked_until = COALESCE(v_blocked, blocked_until)
        WHERE ip_hash = p_ip_hash AND endpoint = p_endpoint;
    END IF;

    -- Opportunistic cleanup of stale windows (> 24 hours)
    IF random() < 0.05 THEN
        DELETE FROM public.master_login_attempts
        WHERE window_started_at < NOW() - INTERVAL '24 hours'
          AND (blocked_until IS NULL OR blocked_until < NOW());
    END IF;

    RETURN json_build_object(
        'allowed', v_blocked IS NULL,
        'attempts', v_attempts,
        'retry_after_seconds', v_retry
    );
END;
$$;

-- Clear IP rate-limit counter on successful login
CREATE OR REPLACE FUNCTION public.finroute_clear_login_rate_limit(
    p_ip_hash TEXT,
    p_endpoint TEXT
) RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    DELETE FROM public.master_login_attempts
    WHERE ip_hash = p_ip_hash AND endpoint = p_endpoint;
END;
$$;

REVOKE ALL ON FUNCTION public.finroute_check_login_rate_limit(TEXT, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.finroute_record_login_failure(TEXT, TEXT, INT, INT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.finroute_clear_login_rate_limit(TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.finroute_check_login_rate_limit(TEXT, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.finroute_record_login_failure(TEXT, TEXT, INT, INT) TO service_role;
GRANT EXECUTE ON FUNCTION public.finroute_clear_login_rate_limit(TEXT, TEXT) TO service_role;

-- Update verify_tenant_login: return generic failure when locked (no email enumeration)
CREATE OR REPLACE FUNCTION public.verify_tenant_login(p_email TEXT, p_password TEXT)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_tenant RECORD;
    v_creds RECORD;
    v_db RECORD;
    v_clean_email TEXT := LOWER(TRIM(p_email));
    v_generic_fail CONSTANT TEXT := 'Invalid email or password.';
BEGIN
    SELECT * INTO v_creds FROM master_credentials WHERE LOWER(TRIM(email)) = v_clean_email;
    IF NOT FOUND THEN
        PERFORM crypt(COALESCE(p_password, ''), gen_salt('bf', 10));
        RETURN json_build_object('success', false, 'message', v_generic_fail);
    END IF;

    IF v_creds.locked_until IS NOT NULL AND v_creds.locked_until > NOW() THEN
        -- Burn comparable bcrypt time and return generic error to avoid account enumeration
        PERFORM crypt(COALESCE(p_password, ''), gen_salt('bf', 10));
        RETURN json_build_object('success', false, 'message', v_generic_fail);
    END IF;

    IF v_creds.password_hash IS NULL
       OR v_creds.password_hash !~ '^\$2[abxy]\$\d{2}\$'
       OR v_creds.password_hash <> crypt(TRIM(COALESCE(p_password, '')), v_creds.password_hash) THEN
        UPDATE master_credentials
        SET failed_attempts = failed_attempts + 1,
            locked_until = CASE WHEN failed_attempts + 1 >= 5 THEN NOW() + INTERVAL '15 minutes' ELSE NULL END
        WHERE id = v_creds.id;
        RETURN json_build_object('success', false, 'message', v_generic_fail);
    END IF;

    SELECT * INTO v_tenant FROM master_tenants WHERE id = v_creds.tenant_id;
    IF NOT FOUND THEN
        RETURN json_build_object('success', false, 'message', v_generic_fail);
    END IF;

    IF v_tenant.status <> 'active' THEN
        RETURN json_build_object('success', false, 'message', 'Account is ' || v_tenant.status || '. Please contact administrator.');
    END IF;

    IF v_creds.expires_at IS NOT NULL AND v_creds.expires_at < NOW() THEN
        RETURN json_build_object('success', false, 'message', 'Account access has expired. Please contact administrator.');
    END IF;

    UPDATE master_credentials
    SET failed_attempts = 0, locked_until = NULL, last_login = NOW()
    WHERE id = v_creds.id;

    SELECT * INTO v_db FROM master_db_configs WHERE tenant_id = v_tenant.id;
    IF NOT FOUND THEN
        RETURN json_build_object('success', false, 'message', 'Tenant dedicated database is not assigned yet.');
    END IF;

    RETURN json_build_object(
        'success', true,
        'tenant_id', v_tenant.id,
        'email', v_tenant.email,
        'client_name', v_tenant.client_name,
        'business_name', v_tenant.business_name,
        'tenant_supabase_url', v_db.tenant_supabase_url,
        'tenant_anon_key', v_db.tenant_anon_key,
        'tenant_auth_required', COALESCE(v_db.tenant_auth_required, false),
        'expires_at', v_creds.expires_at
    );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.verify_tenant_login(TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.verify_tenant_login(TEXT, TEXT) TO service_role;

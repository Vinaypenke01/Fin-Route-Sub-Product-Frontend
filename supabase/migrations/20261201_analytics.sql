-- ==============================================================================
-- FINROUTE MASTER DATABASE: ADMIN ANALYTICS
-- Run in the Master Supabase project SQL Editor AFTER 20261128_client_errors.sql.
-- Safe to run more than once.
--
-- Daily COUNTS only, for the super-admin Analytics tab:
--   master_site_daily             website visits and a few public events
--   master_tenant_activity_daily  sign-ins and minutes active per business
--   master_tenant_metrics_daily   nightly size of each business (no money)
--
-- No cookies, IP addresses, visitor ids, customer names or amounts are stored.
-- Only the Edge Functions write (service role); super-admins read. Rows older
-- than 2 years are removed by finroute_analytics_cleanup().
-- Days are counted in India time (Asia/Kolkata).
-- ==============================================================================

-- 1. Website: one row per day x page x source x device x language x event
CREATE TABLE IF NOT EXISTS public.master_site_daily (
    day     DATE NOT NULL,
    page    TEXT NOT NULL,
    source  TEXT NOT NULL,
    device  TEXT NOT NULL,
    lang    TEXT NOT NULL,
    event   TEXT NOT NULL,
    count   INT  NOT NULL DEFAULT 0 CHECK (count >= 0),
    PRIMARY KEY (day, page, source, device, lang, event)
);
CREATE INDEX IF NOT EXISTS idx_site_daily_day ON public.master_site_daily (day DESC);

-- 2. Lender activity: one row per business per day
CREATE TABLE IF NOT EXISTS public.master_tenant_activity_daily (
    tenant_id   UUID NOT NULL REFERENCES public.master_tenants(id) ON DELETE CASCADE,
    day         DATE NOT NULL,
    sign_ins    INT  NOT NULL DEFAULT 0 CHECK (sign_ins >= 0),
    heartbeats  INT  NOT NULL DEFAULT 0 CHECK (heartbeats >= 0),  -- one per minute the app is open and visible
    PRIMARY KEY (tenant_id, day)
);
CREATE INDEX IF NOT EXISTS idx_tenant_activity_day ON public.master_tenant_activity_daily (day DESC);

-- 3. Business size: one row per business per night (written by the backup run)
CREATE TABLE IF NOT EXISTS public.master_tenant_metrics_daily (
    tenant_id             UUID NOT NULL REFERENCES public.master_tenants(id) ON DELETE CASCADE,
    day                   DATE NOT NULL,
    customers             INT,
    customers_running     INT,
    villages              INT,
    weeks                 INT,
    payments              INT,
    archived_loans        INT,
    closed_periods        INT,
    period_overdue_weeks  INT,
    db_size_bytes         BIGINT,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (tenant_id, day)
);
CREATE INDEX IF NOT EXISTS idx_tenant_metrics_day ON public.master_tenant_metrics_daily (day DESC);

-- 4. Access: super-admins read, nobody else; writes only through the functions below
ALTER TABLE public.master_site_daily ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.master_tenant_activity_daily ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.master_tenant_metrics_daily ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Superadmins can read site analytics" ON public.master_site_daily;
CREATE POLICY "Superadmins can read site analytics"
ON public.master_site_daily FOR SELECT TO authenticated
USING (public.is_super_admin(auth.uid()));

DROP POLICY IF EXISTS "Superadmins can read tenant activity" ON public.master_tenant_activity_daily;
CREATE POLICY "Superadmins can read tenant activity"
ON public.master_tenant_activity_daily FOR SELECT TO authenticated
USING (public.is_super_admin(auth.uid()));

DROP POLICY IF EXISTS "Superadmins can read tenant metrics" ON public.master_tenant_metrics_daily;
CREATE POLICY "Superadmins can read tenant metrics"
ON public.master_tenant_metrics_daily FOR SELECT TO authenticated
USING (public.is_super_admin(auth.uid()));

REVOKE ALL ON public.master_site_daily FROM anon, authenticated;
REVOKE ALL ON public.master_tenant_activity_daily FROM anon, authenticated;
REVOKE ALL ON public.master_tenant_metrics_daily FROM anon, authenticated;
GRANT SELECT ON public.master_site_daily TO authenticated;
GRANT SELECT ON public.master_tenant_activity_daily TO authenticated;
GRANT SELECT ON public.master_tenant_metrics_daily TO authenticated;

-- 5. Add 1 to today's website counter (values outside the allowed lists are
--    stored as 'other', so nobody can fill the table with made-up labels)
CREATE OR REPLACE FUNCTION public.finroute_track_site_event(
    p_page TEXT, p_source TEXT, p_device TEXT, p_lang TEXT, p_event TEXT
) RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_day    DATE := (NOW() AT TIME ZONE 'Asia/Kolkata')::DATE;
    v_page   TEXT := CASE WHEN p_page   IN ('landing', 'login', 'app') THEN p_page ELSE 'other' END;
    v_source TEXT := CASE WHEN p_source IN ('direct', 'whatsapp', 'google', 'facebook', 'instagram', 'youtube', 'poster', 'status', 'other') THEN p_source ELSE 'other' END;
    v_device TEXT := CASE WHEN p_device IN ('phone', 'tablet', 'desktop') THEN p_device ELSE 'other' END;
    v_lang   TEXT := CASE WHEN p_lang   IN ('en', 'te') THEN p_lang ELSE 'other' END;
BEGIN
    IF p_event NOT IN ('visit', 'contact_whatsapp', 'signin_open', 'signin_ok', 'tour_start', 'tour_chapter_done') THEN
        RAISE EXCEPTION 'Unknown analytics event';
    END IF;
    INSERT INTO public.master_site_daily AS s (day, page, source, device, lang, event, count)
    VALUES (v_day, v_page, v_source, v_device, v_lang, p_event, 1)
    ON CONFLICT (day, page, source, device, lang, event)
    DO UPDATE SET count = s.count + 1;
END;
$$;

-- 6. Add 1 sign-in or 1 heartbeat (= 1 minute active) for a business today
CREATE OR REPLACE FUNCTION public.finroute_track_tenant_activity(p_tenant_id UUID, p_kind TEXT)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_day DATE := (NOW() AT TIME ZONE 'Asia/Kolkata')::DATE;
BEGIN
    IF p_kind NOT IN ('sign_in', 'heartbeat') THEN
        RAISE EXCEPTION 'Unknown activity kind';
    END IF;
    INSERT INTO public.master_tenant_activity_daily AS a (tenant_id, day, sign_ins, heartbeats)
    VALUES (p_tenant_id, v_day, CASE WHEN p_kind = 'sign_in' THEN 1 ELSE 0 END, CASE WHEN p_kind = 'heartbeat' THEN 1 ELSE 0 END)
    ON CONFLICT (tenant_id, day) DO UPDATE SET
        sign_ins   = a.sign_ins   + CASE WHEN p_kind = 'sign_in'   THEN 1 ELSE 0 END,
        heartbeats = a.heartbeats + CASE WHEN p_kind = 'heartbeat' THEN 1 ELSE 0 END;
END;
$$;

-- 7. Remove analytics older than 2 years (called by the nightly backup run)
CREATE OR REPLACE FUNCTION public.finroute_analytics_cleanup()
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_cutoff DATE := ((NOW() AT TIME ZONE 'Asia/Kolkata')::DATE - INTERVAL '2 years')::DATE;
BEGIN
    DELETE FROM public.master_site_daily WHERE day < v_cutoff;
    DELETE FROM public.master_tenant_activity_daily WHERE day < v_cutoff;
    DELETE FROM public.master_tenant_metrics_daily WHERE day < v_cutoff;
END;
$$;

REVOKE ALL ON FUNCTION public.finroute_track_site_event(TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.finroute_track_tenant_activity(UUID, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.finroute_analytics_cleanup() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.finroute_track_site_event(TEXT, TEXT, TEXT, TEXT, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.finroute_track_tenant_activity(UUID, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.finroute_analytics_cleanup() TO service_role;

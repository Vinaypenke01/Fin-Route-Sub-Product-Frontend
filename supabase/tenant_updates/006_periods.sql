-- ==============================================================================
-- FINROUTE TENANT UPDATE 006: 4-month ledger periods (close, lock, archive)
-- Run in EACH tenant's own Supabase project (SQL Editor). Safe to run twice.
-- Requires updates 001-005 and tenant_lockdown.sql.
--
-- * A closed period is LOCKED: the database refuses changes to its weeks,
--   payments and cash settlement (mistakes are fixed with an adjustment in
--   the current period).
-- * Each period's report (PDF, spreadsheet, data file) is kept in the private
--   storage bucket "period-reports". Report files are never deleted.
-- * Payment detail is kept for the last 3 closed periods (tenant_settings.
--   periods_kept). Older payment rows are folded into customers.carried_paid;
--   weeks and the weekly cash settlement are NEVER deleted, and every week's
--   collections are frozen in weekly_reconciliation.collections_snapshot.
-- Nothing changes for the operator until the first period is closed.
-- See docs/PERIOD_CLOSING_PLAN.md.
-- ==============================================================================

-- ---------------------------------------------------------------------------
-- 1. New columns
-- ---------------------------------------------------------------------------
ALTER TABLE public.customers
    ADD COLUMN IF NOT EXISTS carried_paid NUMERIC(12, 2) NOT NULL DEFAULT 0;

ALTER TABLE public.weekly_reconciliation
    ADD COLUMN IF NOT EXISTS collections_snapshot NUMERIC(12, 2);

ALTER TABLE public.tenant_settings
    ADD COLUMN IF NOT EXISTS period_months INT NOT NULL DEFAULT 4,
    ADD COLUMN IF NOT EXISTS periods_kept INT NOT NULL DEFAULT 3;

-- ---------------------------------------------------------------------------
-- 2. Periods
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.periods (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    period_no     INT NOT NULL UNIQUE,
    start_week_id VARCHAR(50) NOT NULL,
    end_week_id   VARCHAR(50) NOT NULL,
    start_col     INT NOT NULL,
    end_col       INT NOT NULL,
    start_date    DATE,
    end_date      DATE,
    status        TEXT NOT NULL DEFAULT 'closed' CHECK (status IN ('closed', 'purged')),
    totals        JSONB NOT NULL DEFAULT '{}'::jsonb,
    pdf_path      TEXT,
    sheet_path    TEXT,
    json_path     TEXT,
    pdf_bytes     BIGINT,
    json_sha256   TEXT,
    closed_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    closed_by     TEXT,
    purged_at     TIMESTAMPTZ,
    CHECK (end_col >= start_col)
);

ALTER TABLE public.periods ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Operators read periods" ON public.periods;
CREATE POLICY "Operators read periods"
ON public.periods FOR SELECT TO authenticated
USING (public.is_finroute_operator());

-- Read-only for operators: periods are created and changed only by the
-- functions below.
REVOKE ALL ON public.periods FROM anon, authenticated;
GRANT SELECT ON public.periods TO authenticated;

-- ---------------------------------------------------------------------------
-- 3. Adjustments (corrections for closed weeks, booked in the current week)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.adjustments (
    id            VARCHAR(100) PRIMARY KEY,
    week_id       VARCHAR(50) NOT NULL REFERENCES public.weeks(id) ON DELETE RESTRICT,
    customer_id   VARCHAR(100) REFERENCES public.customers(id) ON DELETE SET NULL,
    kind          TEXT NOT NULL CHECK (kind IN ('payment', 'expenses', 'amount_given', 'salaries')),
    amount        NUMERIC(12, 2) NOT NULL CHECK (amount <> 0),
    reason        TEXT NOT NULL CHECK (length(trim(reason)) > 0),
    ref_period_no INT,
    ref_week_id   VARCHAR(50),
    created_by    TEXT,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (kind <> 'payment' OR customer_id IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_adjustments_week ON public.adjustments (week_id);
CREATE INDEX IF NOT EXISTS idx_adjustments_customer ON public.adjustments (customer_id);

ALTER TABLE public.adjustments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Operators full access adjustments" ON public.adjustments;
CREATE POLICY "Operators full access adjustments"
ON public.adjustments FOR ALL TO authenticated
USING (public.is_finroute_operator())
WITH CHECK (public.is_finroute_operator());

-- An adjustment is entered or removed, never edited.
REVOKE ALL ON public.adjustments FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.adjustments TO authenticated;

-- ---------------------------------------------------------------------------
-- 4. Lock: refuse changes to weeks inside a closed period
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.finroute_col_locked(p_col INT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT p_col IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.periods p
        WHERE p_col BETWEEN p.start_col AND p.end_col
    );
$$;

CREATE OR REPLACE FUNCTION public.finroute_week_locked(p_week_id TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT public.finroute_col_locked((SELECT w.col_index FROM public.weeks w WHERE w.id = p_week_id));
$$;

REVOKE ALL ON FUNCTION public.finroute_col_locked(INT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.finroute_week_locked(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.finroute_col_locked(INT) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.finroute_week_locked(TEXT) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.finroute_guard_closed_weeks()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_locked BOOLEAN := FALSE;
BEGIN
    -- The close / purge / renew / reopen functions below may change locked rows
    IF COALESCE(current_setting('finroute.period_bypass', true), '') <> '' THEN
        RETURN COALESCE(NEW, OLD);
    END IF;

    -- Rows removed only because their customer was deleted
    IF TG_OP = 'DELETE' AND pg_trigger_depth() > 1 THEN
        RETURN OLD;
    END IF;

    -- Re-saving identical values (e.g. the app re-sends all week dates) is fine
    IF TG_OP = 'UPDATE' AND (to_jsonb(NEW) - 'updated_at') = (to_jsonb(OLD) - 'updated_at') THEN
        RETURN NEW;
    END IF;

    -- An upsert runs the INSERT check first, even when the row exists and
    -- nothing changes; let identical re-saves through (the UPDATE that
    -- follows is checked again above).
    IF TG_OP = 'INSERT' THEN
        IF TG_TABLE_NAME = 'weeks' THEN
            IF (SELECT to_jsonb(x) - 'created_at' - 'updated_at' FROM public.weeks x WHERE x.id = NEW.id)
               = (to_jsonb(NEW) - 'created_at' - 'updated_at') THEN
                RETURN NEW;
            END IF;
        ELSIF TG_TABLE_NAME = 'weekly_reconciliation' THEN
            IF (SELECT to_jsonb(x) - 'updated_at' - 'collections_snapshot' FROM public.weekly_reconciliation x WHERE x.week_id = NEW.week_id)
               = (to_jsonb(NEW) - 'updated_at' - 'collections_snapshot') THEN
                RETURN NEW;
            END IF;
        ELSIF TG_TABLE_NAME = 'payments' THEN
            IF (SELECT to_jsonb(x) - 'updated_at' - 'id' FROM public.payments x
                WHERE x.customer_id = NEW.customer_id AND x.week_id = NEW.week_id)
               = (to_jsonb(NEW) - 'updated_at' - 'id') THEN
                RETURN NEW;
            END IF;
        END IF;
    END IF;

    IF TG_TABLE_NAME = 'weeks' THEN
        IF TG_OP IN ('UPDATE', 'DELETE') THEN
            v_locked := public.finroute_col_locked(OLD.col_index);
        END IF;
        IF NOT v_locked AND TG_OP IN ('INSERT', 'UPDATE') THEN
            v_locked := public.finroute_col_locked(NEW.col_index);
        END IF;
    ELSE
        IF TG_OP IN ('UPDATE', 'DELETE') THEN
            v_locked := public.finroute_week_locked(OLD.week_id);
        END IF;
        IF NOT v_locked AND TG_OP IN ('INSERT', 'UPDATE') THEN
            v_locked := public.finroute_week_locked(NEW.week_id);
        END IF;
    END IF;

    IF v_locked THEN
        RAISE EXCEPTION 'This week belongs to a closed period and cannot be changed. Add an adjustment in the current period instead.'
            USING ERRCODE = 'P0001', HINT = 'period_locked';
    END IF;

    RETURN COALESCE(NEW, OLD);
END;
$$;

REVOKE ALL ON FUNCTION public.finroute_guard_closed_weeks() FROM PUBLIC, anon, authenticated;

DO $$
DECLARE
    t TEXT;
BEGIN
    FOREACH t IN ARRAY ARRAY['payments', 'weekly_reconciliation', 'weeks', 'adjustments']
    LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS trg_finroute_period_lock ON public.%I', t);
        EXECUTE format(
            'CREATE TRIGGER trg_finroute_period_lock BEFORE INSERT OR UPDATE OR DELETE ON public.%I '
            'FOR EACH ROW EXECUTE FUNCTION public.finroute_guard_closed_weeks()', t
        );
    END LOOP;
END $$;

-- ---------------------------------------------------------------------------
-- 5. Change history: also record periods and adjustments, and do not flood
--    the history with the thousands of rows a purge removes (one entry per
--    period is recorded instead).
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.finroute_log_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_old JSONB := CASE WHEN TG_OP IN ('UPDATE', 'DELETE') THEN to_jsonb(OLD) ELSE NULL END;
    v_new JSONB := CASE WHEN TG_OP IN ('INSERT', 'UPDATE') THEN to_jsonb(NEW) ELSE NULL END;
    v_row JSONB := COALESCE(v_new, v_old);
    v_record_id TEXT;
    v_old_diff JSONB := '{}'::jsonb;
    v_new_diff JSONB := '{}'::jsonb;
    v_key TEXT;
BEGIN
    -- Payments removed only because their customer/week was deleted are noise:
    -- the customer/week deletion itself is recorded.
    IF TG_TABLE_NAME = 'payments' AND TG_OP = 'DELETE' AND pg_trigger_depth() > 1 THEN
        RETURN NULL;
    END IF;

    -- A period purge is recorded once, on the period itself
    IF current_setting('finroute.period_bypass', true) = 'purge'
       AND TG_TABLE_NAME IN ('payments', 'customers') THEN
        RETURN NULL;
    END IF;

    v_record_id := CASE TG_TABLE_NAME
        WHEN 'payments' THEN (v_row ->> 'customer_id') || ':' || (v_row ->> 'week_id')
        WHEN 'weekly_reconciliation' THEN v_row ->> 'week_id'
        ELSE v_row ->> 'id'
    END;

    IF TG_OP = 'UPDATE' THEN
        -- Keep only the fields that actually changed (ignore timestamps)
        FOR v_key IN SELECT jsonb_object_keys(v_new) LOOP
            IF v_key NOT IN ('updated_at', 'created_at')
               AND (v_old -> v_key) IS DISTINCT FROM (v_new -> v_key) THEN
                v_old_diff := v_old_diff || jsonb_build_object(v_key, v_old -> v_key);
                v_new_diff := v_new_diff || jsonb_build_object(v_key, v_new -> v_key);
            END IF;
        END LOOP;
        IF v_new_diff = '{}'::jsonb THEN
            RETURN NULL; -- nothing meaningful changed
        END IF;
        v_old := v_old_diff;
        v_new := v_new_diff;
    END IF;

    INSERT INTO public.change_log (table_name, record_id, action, old_values, new_values, changed_by, changed_by_email)
    VALUES (
        TG_TABLE_NAME,
        v_record_id,
        lower(TG_OP),
        v_old,
        v_new,
        auth.uid(),
        COALESCE(auth.jwt() ->> 'email', CASE WHEN auth.role() = 'service_role' THEN 'FinRoute server' ELSE NULL END)
    );

    -- Occasional cleanup: keep two years of history
    IF random() < 0.002 THEN
        DELETE FROM public.change_log WHERE changed_at < NOW() - INTERVAL '2 years';
    END IF;

    RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.finroute_log_change() FROM PUBLIC, anon, authenticated;

DO $$
DECLARE
    t TEXT;
BEGIN
    FOREACH t IN ARRAY ARRAY['periods', 'adjustments']
    LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS trg_finroute_change_log ON public.%I', t);
        EXECUTE format(
            'CREATE TRIGGER trg_finroute_change_log AFTER INSERT OR UPDATE OR DELETE ON public.%I '
            'FOR EACH ROW EXECUTE FUNCTION public.finroute_log_change()', t
        );
    END LOOP;
END $$;

-- ---------------------------------------------------------------------------
-- 6. Private storage for period reports
-- ---------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('period-reports', 'period-reports', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Operators upload period reports" ON storage.objects;
CREATE POLICY "Operators upload period reports"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'period-reports' AND public.is_finroute_operator());

DROP POLICY IF EXISTS "Operators read period reports" ON storage.objects;
CREATE POLICY "Operators read period reports"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'period-reports' AND public.is_finroute_operator());
-- No UPDATE or DELETE policy: report files can never be replaced or removed
-- by the app.

-- ---------------------------------------------------------------------------
-- 7. Purge: fold an old period's payment rows into carried_paid
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.finroute_purge_period(p_period_id UUID)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    p public.periods%ROWTYPE;
    v_week_ids TEXT[];
    v_before NUMERIC;
    v_after NUMERIC;
    v_removed INT;
BEGIN
    IF NOT (public.is_finroute_operator() OR auth.role() = 'service_role') THEN
        RAISE EXCEPTION 'Not allowed.' USING ERRCODE = '42501';
    END IF;

    SELECT * INTO p FROM public.periods WHERE id = p_period_id FOR UPDATE;
    IF NOT FOUND OR p.status <> 'closed' THEN
        RAISE EXCEPTION 'Period not found or already purged.';
    END IF;

    -- Operators can only purge periods older than the ones that must be kept
    IF auth.role() <> 'service_role' AND p.period_no > COALESCE((
        SELECT period_no FROM public.periods WHERE status = 'closed'
        ORDER BY period_no DESC
        OFFSET GREATEST(COALESCE((SELECT periods_kept FROM public.tenant_settings LIMIT 1), 3), 1)
        LIMIT 1
    ), 0) THEN
        RAISE EXCEPTION 'Period % is still within the kept periods.', p.period_no;
    END IF;

    -- The report files must exist before any detail is removed
    IF p.pdf_path IS NULL OR p.json_path IS NULL
       OR NOT EXISTS (SELECT 1 FROM storage.objects o WHERE o.bucket_id = 'period-reports' AND o.name = p.pdf_path)
       OR NOT EXISTS (SELECT 1 FROM storage.objects o WHERE o.bucket_id = 'period-reports' AND o.name = p.json_path) THEN
        RAISE EXCEPTION 'Period % has no stored report; its detail is kept.', p.period_no;
    END IF;

    SELECT array_agg(w.id) INTO v_week_ids
    FROM public.weeks w WHERE w.col_index BETWEEN p.start_col AND p.end_col;

    IF EXISTS (
        SELECT 1 FROM unnest(v_week_ids) AS wid
        LEFT JOIN public.weekly_reconciliation r ON r.week_id = wid
        WHERE r.collections_snapshot IS NULL
    ) THEN
        RAISE EXCEPTION 'Period % has weeks without frozen collections; its detail is kept.', p.period_no;
    END IF;

    v_before := COALESCE((SELECT sum(amount) FROM public.payments), 0)
              + COALESCE((SELECT sum(carried_paid) FROM public.customers), 0);

    PERFORM set_config('finroute.period_bypass', 'purge', true);

    UPDATE public.customers c
    SET carried_paid = c.carried_paid + s.total
    FROM (
        SELECT customer_id, sum(amount) AS total
        FROM public.payments
        WHERE week_id = ANY (v_week_ids)
        GROUP BY customer_id
    ) s
    WHERE c.id = s.customer_id;

    UPDATE public.customers
    SET past_cycle_payments = past_cycle_payments - v_week_ids
    WHERE past_cycle_payments IS NOT NULL AND past_cycle_payments ?| v_week_ids;

    DELETE FROM public.payments WHERE week_id = ANY (v_week_ids);
    GET DIAGNOSTICS v_removed = ROW_COUNT;

    v_after := COALESCE((SELECT sum(amount) FROM public.payments), 0)
             + COALESCE((SELECT sum(carried_paid) FROM public.customers), 0);
    IF v_before <> v_after THEN
        RAISE EXCEPTION 'Purge check failed (% vs %); nothing was changed.', v_before, v_after;
    END IF;

    PERFORM set_config('finroute.period_bypass', '', true);

    UPDATE public.periods
    SET status = 'purged', purged_at = NOW(),
        totals = totals || jsonb_build_object('payment_rows_removed', v_removed)
    WHERE id = p.id;

    RETURN v_removed;
END;
$$;

REVOKE ALL ON FUNCTION public.finroute_purge_period(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.finroute_purge_period(UUID) TO authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 8. Close a period (called by the app after the report files are uploaded)
--    p_collections: { "<week id>": <collections shown in the report>, ... }
--    p_totals:      period totals shown in the report
--    p_files:       { "pdf": path, "sheet": path, "json": path,
--                     "pdf_bytes": n, "json_sha256": "..." }
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.finroute_close_period(
    p_end_week_id TEXT,
    p_collections JSONB,
    p_totals JSONB,
    p_files JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_start_col INT;
    v_end_col INT;
    v_start_week public.weeks%ROWTYPE;
    v_end_week public.weeks%ROWTYPE;
    v_period_no INT;
    v_period_id UUID;
    v_keep INT;
    w RECORD;
    v_value NUMERIC;
    v_db_sum NUMERIC;
    v_purged JSONB := '[]'::jsonb;
    r RECORD;
BEGIN
    IF NOT (public.is_finroute_operator() OR auth.role() = 'service_role') THEN
        RAISE EXCEPTION 'Not allowed.' USING ERRCODE = '42501';
    END IF;

    -- One close at a time
    PERFORM pg_advisory_xact_lock(hashtext('finroute_close_period'));

    SELECT * INTO v_end_week FROM public.weeks WHERE id = p_end_week_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Week % not found.', p_end_week_id;
    END IF;
    v_end_col := v_end_week.col_index;

    SELECT * INTO v_start_week FROM public.weeks
    WHERE col_index > COALESCE((SELECT max(end_col) FROM public.periods), -2147483648)
    ORDER BY col_index LIMIT 1;
    IF NOT FOUND OR v_start_week.col_index > v_end_col THEN
        RAISE EXCEPTION 'There are no open weeks up to %.', v_end_week.label;
    END IF;
    v_start_col := v_start_week.col_index;

    -- Report files must be stored before the period is locked
    IF NOT EXISTS (SELECT 1 FROM storage.objects o WHERE o.bucket_id = 'period-reports' AND o.name = p_files ->> 'pdf')
       OR NOT EXISTS (SELECT 1 FROM storage.objects o WHERE o.bucket_id = 'period-reports' AND o.name = p_files ->> 'json') THEN
        RAISE EXCEPTION 'The period report was not uploaded. Please try again.';
    END IF;

    -- Freeze each week's collections (exactly what the report shows)
    FOR w IN SELECT id, label FROM public.weeks WHERE col_index BETWEEN v_start_col AND v_end_col ORDER BY col_index LOOP
        IF NOT (p_collections ? w.id) THEN
            RAISE EXCEPTION 'Collections for % are missing. Reload and try again.', w.label;
        END IF;
        v_value := (p_collections ->> w.id)::NUMERIC;
        -- Lowest the report may show: the payments stored for the week, less
        -- any negative payment corrections booked in it
        v_db_sum := COALESCE((SELECT sum(amount) FROM public.payments WHERE week_id = w.id), 0)
                  + COALESCE((SELECT sum(amount) FROM public.adjustments
                              WHERE week_id = w.id AND kind = 'payment' AND amount < 0), 0);
        IF v_value + 0.01 < v_db_sum THEN
            RAISE EXCEPTION 'Collections for % do not match the database. Reload and try again.', w.label;
        END IF;
        INSERT INTO public.weekly_reconciliation (week_id, collections_snapshot)
        VALUES (w.id, v_value)
        ON CONFLICT (week_id) DO UPDATE SET collections_snapshot = EXCLUDED.collections_snapshot;
    END LOOP;

    v_period_no := COALESCE((SELECT max(period_no) FROM public.periods), 0) + 1;

    INSERT INTO public.periods (
        period_no, start_week_id, end_week_id, start_col, end_col, start_date, end_date,
        status, totals, pdf_path, sheet_path, json_path, pdf_bytes, json_sha256, closed_by
    ) VALUES (
        v_period_no, v_start_week.id, v_end_week.id, v_start_col, v_end_col,
        v_start_week.week_date, v_end_week.week_date,
        'closed', COALESCE(p_totals, '{}'::jsonb),
        p_files ->> 'pdf', NULLIF(p_files ->> 'sheet', ''), p_files ->> 'json',
        NULLIF(p_files ->> 'pdf_bytes', '')::BIGINT, NULLIF(p_files ->> 'json_sha256', ''),
        COALESCE(auth.jwt() ->> 'email', 'FinRoute server')
    )
    RETURNING id INTO v_period_id;

    -- Keep payment detail for the newest N closed periods only
    v_keep := GREATEST(COALESCE((SELECT periods_kept FROM public.tenant_settings LIMIT 1), 3), 1);
    FOR r IN
        SELECT id, period_no FROM public.periods
        WHERE status = 'closed'
        ORDER BY period_no DESC
        OFFSET v_keep
    LOOP
        PERFORM public.finroute_purge_period(r.id);
        v_purged := v_purged || to_jsonb(r.period_no);
    END LOOP;

    RETURN jsonb_build_object('period_id', v_period_id, 'period_no', v_period_no, 'purged', v_purged);
END;
$$;

REVOKE ALL ON FUNCTION public.finroute_close_period(TEXT, JSONB, JSONB, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.finroute_close_period(TEXT, JSONB, JSONB, JSONB) TO authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 9. Reopen the latest closed period (FinRoute admin only, via the server)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.finroute_reopen_period(p_reason TEXT)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    p public.periods%ROWTYPE;
BEGIN
    IF auth.role() <> 'service_role' THEN
        RAISE EXCEPTION 'Only the FinRoute administrator can reopen a period.' USING ERRCODE = '42501';
    END IF;
    IF p_reason IS NULL OR length(trim(p_reason)) = 0 THEN
        RAISE EXCEPTION 'A reason is required.';
    END IF;

    SELECT * INTO p FROM public.periods ORDER BY period_no DESC LIMIT 1 FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'There is no closed period.';
    END IF;
    IF p.status <> 'closed' THEN
        RAISE EXCEPTION 'Period % has already been archived and cannot be reopened.', p.period_no;
    END IF;

    PERFORM set_config('finroute.period_bypass', 'reopen', true);
    UPDATE public.weekly_reconciliation r
    SET collections_snapshot = NULL
    FROM public.weeks w
    WHERE w.id = r.week_id AND w.col_index BETWEEN p.start_col AND p.end_col;

    INSERT INTO public.change_log (table_name, record_id, action, old_values, new_values, changed_by_email)
    VALUES ('periods', p.id::TEXT, 'update', jsonb_build_object('status', 'closed'),
            jsonb_build_object('status', 'reopened', 'reason', p_reason), 'FinRoute server');

    DELETE FROM public.periods WHERE id = p.id;
    RETURN p.period_no;
END;
$$;

REVOKE ALL ON FUNCTION public.finroute_reopen_period(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.finroute_reopen_period(TEXT) TO service_role;

-- ---------------------------------------------------------------------------
-- 10. Loan renewal in one step (it must be able to clear the customer's
--     payment rows in closed weeks; their week totals are frozen already)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.finroute_renew_customer(
    p_customer_id TEXT,
    p_new_amount NUMERIC,
    p_new_date DATE,
    p_renewed_at_week TEXT,
    p_past_cycle_payments JSONB,
    p_archive JSONB
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF NOT (public.is_finroute_operator() OR auth.role() = 'service_role') THEN
        RAISE EXCEPTION 'Not allowed.' USING ERRCODE = '42501';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM public.customers WHERE id = p_customer_id) THEN
        RAISE EXCEPTION 'Customer not found.';
    END IF;

    IF p_archive IS NOT NULL THEN
        INSERT INTO public.loan_archive (
            id, original_customer_id, name, phone, village_name, village_id, disbursed, original_amount,
            total_repaid, final_balance, status, reason, date_archived, payments_snapshot
        ) VALUES (
            p_archive ->> 'id', p_customer_id, p_archive ->> 'name', COALESCE(p_archive ->> 'phone', ''),
            COALESCE(p_archive ->> 'villageName', ''), NULLIF(p_archive ->> 'villageId', ''),
            COALESCE((p_archive ->> 'disbursed')::NUMERIC, 0), COALESCE((p_archive ->> 'originalAmount')::NUMERIC, 0),
            COALESCE((p_archive ->> 'totalRepaid')::NUMERIC, 0), COALESCE((p_archive ->> 'finalBalance')::NUMERIC, 0),
            'Loan Renewed', 'Loan Renewed', CURRENT_DATE, COALESCE(p_archive -> 'payments', '{}'::jsonb)
        )
        ON CONFLICT (id) DO NOTHING;
    END IF;

    PERFORM set_config('finroute.period_bypass', 'renew', true);
    DELETE FROM public.payments WHERE customer_id = p_customer_id;
    PERFORM set_config('finroute.period_bypass', '', true);

    UPDATE public.customers
    SET disbursed = COALESCE(p_new_amount, 0),
        original_amount = COALESCE(p_new_amount, 0),
        disbursed_date = p_new_date,
        renewed_at_week = p_renewed_at_week,
        past_cycle_payments = COALESCE(p_past_cycle_payments, '{}'::jsonb),
        carried_paid = 0,
        updated_at = NOW()
    WHERE id = p_customer_id;
END;
$$;

REVOKE ALL ON FUNCTION public.finroute_renew_customer(TEXT, NUMERIC, DATE, TEXT, JSONB, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.finroute_renew_customer(TEXT, NUMERIC, DATE, TEXT, JSONB, JSONB) TO authenticated, service_role;

-- ---------------------------------------------------------------------------
INSERT INTO public.finroute_schema_version (version, name)
VALUES (6, 'ledger periods')
ON CONFLICT (version) DO NOTHING;

-- Check: should return 6
SELECT max(version) AS current_version FROM public.finroute_schema_version;

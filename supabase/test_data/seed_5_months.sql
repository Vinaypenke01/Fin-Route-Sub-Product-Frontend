-- ==============================================================================
-- FINROUTE TEST DATA: 5 months of made-up ledger data (TEST TENANT ONLY)
--
-- Purpose: try the 4-month period flow (tenant update 006) end to end:
-- reminder -> review -> close -> locked weeks -> corrections -> reports.
--
-- !! This REPLACES the ledger of the tenant you run it in (customers, villages,
-- !! weeks, payments, cash settlement, corrections, loan archive).
-- !! Run it ONLY in the SQL Editor of your dedicated TEST tenant project.
--
-- Safety:
--   1. It does nothing until you change v_confirm below to
--      'YES-THIS-IS-THE-TEST-TENANT'.
--   2. It refuses to run if any period has already been closed.
--   3. Everything runs in one transaction: all or nothing.
--
-- What you get (all names and numbers are made up):
--   * 22 Sunday weeks: 28/06/2026 ... 22/11/2026 (about 5 months)
--   * 3 villages, 30 customers; most start in Week 1, two per village join
--     later (Week 6 and Week 12, shown as "joined later" before that)
--   * weekly instalments with a few missed weeks; 3 customers pay off early
--     (about Week 10), so they are hidden from the screen after the close
--   * weekly cash: expenses every week, salaries every 4th week, loans given
--     when the late customers join
--
-- Expected in the app after running it (and reloading):
--   * banner "The period from 28/06/2026 is complete (22 weeks)"
--   * Review and close suggests Week 18 (25/10/2026) as the last week
--     (last Sunday before 28/10/2026 = start + 4 months)
--   * after closing: the ledger starts at Week 19; the 3 early payers are hidden
-- ==============================================================================

DO $$
DECLARE
    v_confirm TEXT := 'NO';   -- <<< change to 'YES-THIS-IS-THE-TEST-TENANT'

    v_start   DATE := DATE '2026-06-28';
    v_weeks   INT  := 22;
    v_villages TEXT[] := ARRAY['Kothapalli', 'Rampur', 'Gandhinagar'];
    v_first   TEXT[] := ARRAY['రాము', 'సీత', 'లక్ష్మి', 'కృష్ణ', 'రాజు', 'పద్మ', 'వెంకట్', 'సరోజ', 'గోపాల్', 'అనిత'];
    v_amounts NUMERIC[] := ARRAY[10000, 15000, 20000, 25000];

    v_row     INT := 0;
    v_cust_no INT := 0;
    v INT; i INT; w INT;
    v_vil_id  TEXT;
    v_cust_id TEXT;
    v_orig    NUMERIC;
    v_payable NUMERIC;
    v_inst    NUMERIC;
    v_paid    NUMERIC;
    v_start_w INT;
    v_amt     NUMERIC;
    v_given   NUMERIC;
BEGIN
    IF v_confirm <> 'YES-THIS-IS-THE-TEST-TENANT' THEN
        RAISE EXCEPTION 'Not run. Read the header, then set v_confirm to YES-THIS-IS-THE-TEST-TENANT (test tenant only).';
    END IF;
    IF to_regclass('public.periods') IS NOT NULL AND EXISTS (SELECT 1 FROM public.periods) THEN
        RAISE EXCEPTION 'Not run: this tenant already has closed periods. Use a fresh test tenant (or ask the admin to reopen them first).';
    END IF;

    -- 1. Clear the test ledger (children first)
    IF to_regclass('public.adjustments') IS NOT NULL THEN DELETE FROM public.adjustments; END IF;
    DELETE FROM public.payments;
    DELETE FROM public.weekly_reconciliation;
    DELETE FROM public.loan_archive;
    DELETE FROM public.customers;
    DELETE FROM public.weeks;
    DELETE FROM public.villages;

    -- 2. Weeks: 22 Sundays
    FOR w IN 1..v_weeks LOOP
        INSERT INTO public.weeks (id, col_index, label, week_date)
        VALUES (format('week_seed_%s', lpad(w::TEXT, 2, '0')), w, format('Week %s', w), v_start + (w - 1) * 7);
    END LOOP;

    -- 3. Villages and customers
    FOR v IN 1..array_length(v_villages, 1) LOOP
        v_vil_id := format('VIL-SEED-%s', v);
        INSERT INTO public.villages (id, name, display_order) VALUES (v_vil_id, v_villages[v], v);

        v_row := v_row + 1;
        INSERT INTO public.customers (id, village_id, row_order, name, is_village_divider, village_name, disbursed, original_amount)
        VALUES (format('VILLAGE-SEED-%s', v), v_vil_id, v_row, v_villages[v], TRUE, v_villages[v], 0, 0);

        FOR i IN 1..10 LOOP
            v_cust_no := v_cust_no + 1;
            v_row := v_row + 1;
            v_cust_id := format('SEED-%s', lpad(v_cust_no::TEXT, 3, '0'));
            v_orig := v_amounts[1 + (v_cust_no % 4)];
            v_payable := v_orig * 1.2;                         -- 20% charge
            v_inst := round(v_payable / 24);                   -- 24 weekly instalments
            IF i IN (1, 2) AND v = 1 OR (i = 1 AND v = 2) THEN
                v_inst := round(v_payable / 10);               -- 3 early payers (about Week 10)
            END IF;
            v_start_w := CASE i WHEN 9 THEN 6 WHEN 10 THEN 12 ELSE 1 END;

            INSERT INTO public.customers (
                id, village_id, row_order, name, phone, disbursed, original_amount, disbursed_date,
                start_week_id, is_village_divider, village_name
            ) VALUES (
                v_cust_id, v_vil_id, v_row,
                format('%s %s', v_first[i], v_cust_no),
                format('90000%s', lpad((10000 + v_cust_no)::TEXT, 5, '0')),
                v_payable, v_orig, v_start + (v_start_w - 1) * 7,
                CASE WHEN v_start_w > 1 THEN format('week_seed_%s', lpad(v_start_w::TEXT, 2, '0')) END,
                FALSE, v_villages[v]
            );

            -- Payments: one instalment a week from the start week, some missed,
            -- never more than the payable amount
            v_paid := 0;
            FOR w IN v_start_w..v_weeks LOOP
                EXIT WHEN v_paid >= v_payable;
                CONTINUE WHEN (v_cust_no * 7 + w * 3) % 11 = 0;  -- missed week
                v_amt := LEAST(v_inst, v_payable - v_paid);
                INSERT INTO public.payments (customer_id, week_id, amount)
                VALUES (v_cust_id, format('week_seed_%s', lpad(w::TEXT, 2, '0')), v_amt);
                v_paid := v_paid + v_amt;
            END LOOP;
        END LOOP;
    END LOOP;

    -- 4. Weekly cash settlement
    FOR w IN 1..v_weeks LOOP
        SELECT COALESCE(sum(original_amount), 0) INTO v_given
        FROM public.customers
        WHERE start_week_id = format('week_seed_%s', lpad(w::TEXT, 2, '0'));

        INSERT INTO public.weekly_reconciliation (week_id, prev_cash, expenses, amount_given, salaries, notes)
        VALUES (
            format('week_seed_%s', lpad(w::TEXT, 2, '0')),
            CASE WHEN w = 1 THEN 150000 END,                   -- opening cash; later weeks roll over
            300 + (w % 3) * 100,
            v_given,
            CASE WHEN w % 4 = 0 THEN 6000 ELSE 0 END,
            'test data'
        );
    END LOOP;

    RAISE NOTICE 'Seeded % weeks, % villages, % customers, % payments.',
        v_weeks, array_length(v_villages, 1), v_cust_no, (SELECT count(*) FROM public.payments);
END $$;

-- Check (should show 22 weeks, 30 customers, 527 payments)
SELECT
    (SELECT count(*) FROM public.weeks) AS weeks,
    (SELECT count(*) FROM public.customers WHERE NOT is_village_divider) AS customers,
    (SELECT count(*) FROM public.payments) AS payments,
    (SELECT min(week_date) FROM public.weeks) AS first_week,
    (SELECT max(week_date) FROM public.weeks) AS last_week;

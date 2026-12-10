-- ============================================================================
-- FinRoute Collect — Master Migration: Lender Plan Duration & End Date
-- ============================================================================
-- Safe to run multiple times (idempotent). Stores optional subscription
-- duration (in months) and usage end date on public.master_tenants.
-- ============================================================================

ALTER TABLE public.master_tenants
  ADD COLUMN IF NOT EXISTS plan_duration_months integer
    CHECK (plan_duration_months IS NULL OR plan_duration_months > 0),
  ADD COLUMN IF NOT EXISTS plan_end_date date;

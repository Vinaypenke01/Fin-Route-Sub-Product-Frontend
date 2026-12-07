-- ============================================================================
-- FinRoute Collect — Tenant Update 008: Lender Profile & Collection Day
-- ============================================================================
-- Safe to run multiple times (idempotent). Adds lender profile fields and
-- configurable collection_day to public.tenant_settings.
-- ============================================================================

ALTER TABLE public.tenant_settings
  ADD COLUMN IF NOT EXISTS business_name text,
  ADD COLUMN IF NOT EXISTS lender_name text,
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS collection_day text DEFAULT 'Weekly',
  ADD COLUMN IF NOT EXISTS notes text;

INSERT INTO public.finroute_schema_version (version, name)
VALUES (8, 'lender profile and collection day')
ON CONFLICT (version) DO NOTHING;

SELECT max(version) AS current_version FROM public.finroute_schema_version;

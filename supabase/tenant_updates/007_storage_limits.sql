-- ==============================================================================
-- FINROUTE TENANT UPDATE 007: Storage bucket limits & filename guard
-- Run in EACH tenant's own Supabase project (SQL Editor). Safe to run twice.
-- Requires update 006 (period-reports bucket).
--
-- * Caps period-reports uploads at 15 MB per file.
-- * Restricts allowed MIME types to PDF, CSV, and JSON.
-- * Enforces safe period-NN/{report.pdf,ledger.csv,data.json} object paths.
-- ==============================================================================

UPDATE storage.buckets
SET file_size_limit = 15728640, -- 15 MB
    allowed_mime_types = ARRAY['application/pdf', 'text/csv', 'application/json']
WHERE id = 'period-reports';

DROP POLICY IF EXISTS "Operators upload period reports" ON storage.objects;
CREATE POLICY "Operators upload period reports"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
    bucket_id = 'period-reports'
    AND public.is_finroute_operator()
    AND name ~ '^period-[0-9]{2,}[^/]*/(report\.pdf|ledger\.csv|data\.json)$'
);

INSERT INTO public.finroute_schema_version (version, name)
VALUES (7, 'period storage limits')
ON CONFLICT (version) DO NOTHING;

SELECT max(version) AS current_version FROM public.finroute_schema_version;

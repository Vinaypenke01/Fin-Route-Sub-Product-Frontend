// Closing a ledger period (tenant update 006):
//   1. build the PDF (current design), CSV and JSON for the period's weeks,
//   2. upload them to the private "period-reports" bucket,
//   3. call finroute_close_period, which checks the files exist, freezes each
//      week's collections, locks the weeks and archives old detail.
// Files are uploaded first: a period is never locked without its report.
import { periodTitle, periodFolder } from '../utils/periods';

export const PERIOD_BUCKET = 'period-reports';
export const PERIOD_ARCHIVE_FORMAT = 'finroute-period-archive';

async function sha256Hex(text) {
  if (!globalThis.crypto?.subtle) return null;
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

/** The period's complete data as a JSON file (readable without the app). */
export function buildPeriodArchiveJson({ report, periodNo, weeklyReconciliation = {}, adjustments = [], tenant = {} }) {
  const ids = new Set(report.weekIds);
  const pick = obj => Object.fromEntries(Object.entries(obj || {}).filter(([k]) => ids.has(k)));
  return JSON.stringify({
    format: PERIOD_ARCHIVE_FORMAT,
    formatVersion: 1,
    createdAt: new Date().toISOString(),
    tenant,
    period: {
      periodNo,
      startWeekId: report.weekIds[0],
      endWeekId: report.weekIds[report.weekIds.length - 1],
      startDate: report.totals.startDate,
      endDate: report.totals.endDate,
      weeks: report.rangeWeeks.map(w => ({ id: w.id, label: w.label, date: w.date, colIndex: w.colIndex ?? null })),
    },
    totals: report.totals,
    weeklyCash: report.cashRows,
    weeklyReconciliation: pick(weeklyReconciliation),
    customers: report.reportCustomers.filter(c => !c.isVillageDivider).map(c => {
      const row = report.rows.find(r => r.id === c.id) || {};
      return {
        id: c.id,
        name: c.name || '',
        phone: c.phone || '',
        village: c.villageName || '',
        disbursedDate: c.disbursedDate || '',
        originalAmount: Number(c.originalAmount ?? c.disbursed) || 0,
        payable: row.payable ?? (Number(c.disbursed) || 0),
        paidBeforePeriod: row.paidBefore ?? 0,
        paidInPeriod: row.paidInPeriod ?? 0,
        balanceAtClose: row.balance ?? 0,
        renewedAtWeek: c.renewedAtWeek || null,
        payments: pick(c.payments),
        pastCyclePayments: pick(c.pastCyclePayments),
      };
    }),
    adjustments: (adjustments || []).filter(a => ids.has(a.weekId)),
  }, null, 1);
}

/**
 * Builds the files, uploads them and closes the period.
 * `makePdfBlob(title, filename)` and `makeCsvBlob(title, filename)` produce the
 * files (injected so this can be tested without a browser PDF engine).
 * `onStep(text)` reports progress.
 */
export async function closePeriod({
  client,
  report,
  nextPeriodNo,
  includeCsv = true,
  weeklyReconciliation,
  adjustments,
  tenant,
  makePdfBlob,
  makeCsvBlob,
  onStep = () => {},
}) {
  if (!client) throw new Error('Not connected to your database.');
  const title = periodTitle(nextPeriodNo, report.totals.startDate, report.totals.endDate);
  const folder = periodFolder(nextPeriodNo, report.totals.startDate, report.totals.endDate);
  const baseName = `FinRoute_${title.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '')}`;

  onStep('Building the PDF report…');
  const pdfBlob = await makePdfBlob(title, `${baseName}.pdf`);
  if (!pdfBlob || !pdfBlob.size) throw new Error('The PDF could not be created.');

  let csvBlob = null;
  if (includeCsv) {
    onStep('Building the spreadsheet…');
    csvBlob = await makeCsvBlob(title, `${baseName}.csv`);
  }

  onStep('Building the data file…');
  const json = buildPeriodArchiveJson({ report, periodNo: nextPeriodNo, weeklyReconciliation, adjustments, tenant });
  const jsonBlob = new Blob([json], { type: 'application/json' });
  const jsonSha = await sha256Hex(json);

  const files = { pdf: `${folder}/report.pdf`, json: `${folder}/data.json`, sheet: csvBlob ? `${folder}/ledger.csv` : '' };
  const bucket = client.storage.from(PERIOD_BUCKET);
  const upload = async (path, blob, contentType) => {
    const { error } = await bucket.upload(path, blob, { contentType, upsert: false });
    if (error) throw new Error(`Upload failed (${path.split('/').pop()}): ${error.message}`);
  };

  onStep('Uploading the report…');
  await upload(files.pdf, pdfBlob, 'application/pdf');
  await upload(files.json, jsonBlob, 'application/json');
  if (csvBlob) await upload(files.sheet, csvBlob, 'text/csv');

  onStep('Locking the period…');
  const { data, error } = await client.rpc('finroute_close_period', {
    p_end_week_id: report.weekIds[report.weekIds.length - 1],
    p_collections: report.collections,
    p_totals: report.totals,
    p_files: { ...files, pdf_bytes: pdfBlob.size, json_sha256: jsonSha },
  });
  if (error) throw new Error(error.message || 'The period could not be closed.');

  return { result: data, title, baseName, files, pdfBlob, csvBlob, jsonBlob };
}

/** Short-lived private link to a period file. */
export async function periodFileUrl(client, path, { download = false, expiresIn = 600 } = {}) {
  const { data, error } = await client.storage.from(PERIOD_BUCKET).createSignedUrl(path, expiresIn, download ? { download: true } : undefined);
  if (error) throw new Error(error.message || 'Could not open the file.');
  return data.signedUrl;
}

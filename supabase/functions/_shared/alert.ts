// ==============================================================================
// Optional Outbound Failure Alert Helper (Slack / Discord / Webhook compatible)
// Sends sanitized operational summaries only (no borrower PII, no secrets).
// ==============================================================================
declare const Deno: any;

export async function sendOperationalAlert(source: string, text: string): Promise<void> {
  const url = (Deno.env.get('ALERT_WEBHOOK_URL') || '').trim();
  if (!url) return;
  try {
    await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        source,
        text: `[FinRoute ${source}] ${text}`,
        content: `[FinRoute ${source}] ${text}`,
        timestamp: new Date().toISOString(),
      }),
    });
  } catch (err) {
    console.warn('Alert webhook delivery failed:', (err as Error)?.message || err);
  }
}

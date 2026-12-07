// ==============================================================================
// SUPABASE EDGE FUNCTION: keep-alive
// Periodically pings the Master Database and all isolated Tenant Databases
// Prevents Supabase Free Tier databases from pausing (sleeping) after 7 days
// Logs health and latency metrics for the Super Admin dashboard
// ==============================================================================
// @ts-ignore: Deno standard library import
import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { withCors, handleCors, jsonResponse, errorResponse } from '../_shared/cors.ts';
import { getServiceClient, verifySuperAdmin } from '../_shared/auth.ts';
import { pingTenantDatabase, type TenantPingResult } from '../_shared/tenant.ts';
import { sendOperationalAlert } from '../_shared/alert.ts';

declare const Deno: any;

serve(withCors(async (req: Request) => {
  // 1. Handle CORS Preflight
  const corsRes = handleCors(req);
  if (corsRes) return corsRes;

  try {
    const serviceClient = getServiceClient();

    // 2. Measure Master Database Latency
    const masterStart = performance.now();
    const { data: tenantRows, error: masterErr } = await serviceClient
      .from('master_tenants')
      .select(`
        id,
        client_name,
        business_name,
        email,
        status,
        master_db_configs (
          tenant_supabase_url,
          tenant_anon_key
        )
      `);

    const masterLatency = Math.round(performance.now() - masterStart);

    if (masterErr) {
      throw new Error(`Master DB query failed: ${masterErr.message}`);
    }

    const allTenants = tenantRows || [];
    const pingResults: TenantPingResult[] = await Promise.all(allTenants.map((t: any) => pingTenantDatabase(serviceClient, {
      id: t.id,
      name: t.client_name || t.business_name || "Tenant",
      email: t.email,
    })));

    // 4. Update Master Database with Health Metrics
    const nowIso = new Date().toISOString();
    const logRows: any[] = [
      {
        tenant_id: null,
        tenant_name: 'Master Database',
        tenant_email: 'Central Registry',
        database_url: Deno.env.get('SUPABASE_URL') || '',
        status: 'online',
        latency_ms: masterLatency,
        error_message: null,
        created_at: nowIso,
      }
    ];

    for (const r of pingResults) {
      logRows.push({
        tenant_id: r.tenantId,
        tenant_name: r.name,
        tenant_email: r.email,
        database_url: r.dbUrl,
        status: r.status,
        latency_ms: r.latencyMs,
        error_message: r.errorMessage || null,
        created_at: nowIso,
      });

      // Update tenant row in master_tenants
      try {
        await serviceClient
          .from('master_tenants')
          .update({
            last_health_status: r.status,
            last_latency_ms: r.latencyMs,
            last_health_check_at: nowIso,
          })
          .eq('id', r.tenantId);
      } catch (updateErr) {
        console.warn(`Failed to update health status for tenant ${r.tenantId}:`, updateErr);
      }
    }

    // Insert into master_db_health_logs (a failure is reported, never hidden)
    let healthLogsSaved = false;
    let healthLogError: string | null = null;
    if (logRows.length > 0) {
      try {
        const { error: insErr } = await serviceClient.from('master_db_health_logs').insert(logRows);
        if (insErr) {
          healthLogError = insErr.message || String(insErr);
          console.error('master_db_health_logs insert failed:', healthLogError);
        } else {
          healthLogsSaved = true;
        }
      } catch (logErr) {
        healthLogError = String((logErr as Error)?.message || logErr);
        console.error('master_db_health_logs insert failed:', healthLogError);
      }
    }

    const isSuperAdminCaller = await verifySuperAdmin(req).then(() => true).catch(() => false);

    const onlineCount = pingResults.filter((r) => r.status === 'online').length;
    const failedCount = pingResults.filter((r) => r.status === 'sleeping' || r.status === 'error').length;
    if (failedCount > 0) {
      const failedIds = pingResults.filter((r) => r.status === 'sleeping' || r.status === 'error').map((r) => r.tenantId).join(', ');
      await sendOperationalAlert('keep-alive', `${failedCount} tenant DB(s) sleeping/unreachable. Tenant IDs: ${failedIds}`);
    }

    return jsonResponse({
      success: true,
      message: `Keep-alive heartbeat executed. ${onlineCount} databases online, ${failedCount} sleeping/failed.`,
      timestamp: nowIso,
      healthLogsSaved,
      ...(healthLogError ? { healthLogError: healthLogError.slice(0, 300) } : {}),
      masterDb: {
        status: 'online',
        latencyMs: masterLatency,
      },
      summary: {
        totalTenants: pingResults.length,
        onlineCount,
        failedCount,
        unconfiguredCount: pingResults.filter((r) => r.status === 'unconfigured').length,
      },
      // Per-tenant details (names, emails, DB URLs) only for verified super-admins;
      // anonymous callers such as the GitHub cron only get the summary.
      ...(isSuperAdminCaller ? { results: pingResults } : {}),
    });
  } catch (err: any) {
    console.error('Keep-alive execution error:', err);
    return errorResponse(err?.message || 'Keep-alive pinger failed', 500);
  }
}));


// ==============================================================================
// Per-IP Login Rate-Limiting Helper (hashed IP, no raw PII stored)
// ==============================================================================
// @ts-ignore: Supabase JS library import
import type { SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

declare const Deno: any;

export async function getClientIpHash(req: Request): Promise<string | null> {
  const rawIp = (req.headers.get('x-forwarded-for') || req.headers.get('cf-connecting-ip') || '').split(',')[0].trim();
  if (!rawIp) return null;
  const salt = (Deno.env.get('LOGIN_RATE_LIMIT_SALT') || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || 'finroute').slice(0, 32);
  const data = new TextEncoder().encode(`${salt}:${rawIp}`);
  const buf = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function checkLoginRateLimit(
  serviceClient: SupabaseClient,
  ipHash: string | null,
  endpoint: string,
): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  if (!ipHash) return { allowed: true, retryAfterSeconds: 0 };
  try {
    const { data, error } = await serviceClient.rpc('finroute_check_login_rate_limit', {
      p_ip_hash: ipHash,
      p_endpoint: endpoint,
    });
    if (error || !data) return { allowed: true, retryAfterSeconds: 0 };
    return {
      allowed: data.allowed !== false,
      retryAfterSeconds: Number(data.retry_after_seconds) || 0,
    };
  } catch {
    return { allowed: true, retryAfterSeconds: 0 };
  }
}

export async function recordLoginFailure(
  serviceClient: SupabaseClient,
  ipHash: string | null,
  endpoint: string,
  maxAttempts = 15,
  windowMinutes = 15,
): Promise<void> {
  if (!ipHash) return;
  try {
    await serviceClient.rpc('finroute_record_login_failure', {
      p_ip_hash: ipHash,
      p_endpoint: endpoint,
      p_max_attempts: maxAttempts,
      p_window_minutes: windowMinutes,
    });
  } catch {
    // Non-blocking if migration 20261207 has not been applied yet
  }
}

export async function clearLoginRateLimit(
  serviceClient: SupabaseClient,
  ipHash: string | null,
  endpoint: string,
): Promise<void> {
  if (!ipHash) return;
  try {
    await serviceClient.rpc('finroute_clear_login_rate_limit', {
      p_ip_hash: ipHash,
      p_endpoint: endpoint,
    });
  } catch {
    // Ignore
  }
}

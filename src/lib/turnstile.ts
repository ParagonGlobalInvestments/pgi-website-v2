/**
 * Cloudflare Turnstile (bot check on the contact form).
 *
 * The site key is public. Its widget, "PGI contact form" in the Paragon
 * Cloudflare account, only works on paragoninvestments.org and the account's
 * workers.dev previews, so development uses Cloudflare's always-pass test keys.
 */
export const TURNSTILE_SITE_KEY =
  process.env.NODE_ENV === 'production'
    ? '0x4AAAAAAHJBNy2Qoe4eKKRl'
    : '1x00000000000000000000AA';

const TEST_SECRET_KEY = '1x0000000000000000000000000000000AA';
const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

/**
 * Server only. True if the token is valid. Throws when it can't be checked
 * (missing secret, Cloudflare unreachable), so callers never fail open.
 */
export async function verifyTurnstileToken(
  token: string,
  ip?: string
): Promise<boolean> {
  const secret =
    process.env.TURNSTILE_SECRET_KEY ||
    (process.env.NODE_ENV === 'production' ? undefined : TEST_SECRET_KEY);
  if (!secret) throw new Error('TURNSTILE_SECRET_KEY is not set');

  const res = await fetch(VERIFY_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ secret, response: token, remoteip: ip }),
    signal: AbortSignal.timeout(10_000),
  });
  const result = (await res.json()) as {
    success: boolean;
    'error-codes'?: string[];
  };
  if (result.success) return true;

  // A bad secret or Cloudflare outage is our problem, not the visitor's.
  const codes = result['error-codes'] ?? [];
  if (codes.some(c => c.includes('input-secret') || c === 'internal-error')) {
    throw new Error(`Turnstile verification failed: ${codes.join(', ')}`);
  }
  return false;
}

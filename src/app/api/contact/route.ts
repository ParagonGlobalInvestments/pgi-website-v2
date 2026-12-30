import { NextRequest, NextResponse } from 'next/server';
import { requireSupabaseAdminClient } from '@/lib/supabase/admin';
import { createRateLimiter } from '@/lib/observability/rateLimit';
import { parseContactSubmission } from '@/lib/contact';
import { verifyTurnstileToken } from '@/lib/turnstile';

export const dynamic = 'force-dynamic';

// Per-IP fixed window (in memory; per isolate on Workers)
const checkRateLimit = createRateLimiter({
  limit: 5,
  windowMs: 10 * 60 * 1000,
});

function fail(error: string, status: number) {
  return NextResponse.json({ success: false, error }, { status });
}

/**
 * Public contact form submission. Unlike the analytics endpoints, this must
 * report failures: a false success would silently lose someone's message.
 */
export async function POST(req: NextRequest) {
  // Cloudflare sets cf-connecting-ip; x-forwarded-for can be spoofed.
  const ip =
    req.headers.get('cf-connecting-ip') ||
    req.headers.get('x-forwarded-for')?.split(',')[0] ||
    'unknown';
  if (!checkRateLimit(ip)) {
    return fail('Too many messages. Please try again in a few minutes.', 429);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return fail('Invalid JSON body', 400);
  }

  // Honeypot: hidden from people, so only bots fill it in.
  const { extra, turnstileToken } = (body ?? {}) as {
    extra?: unknown;
    turnstileToken?: unknown;
  };
  if (extra) {
    return fail('Your message could not be sent', 400);
  }

  const parsed = parseContactSubmission(body);
  if (!parsed.ok) return fail(parsed.error, 400);

  try {
    if (
      typeof turnstileToken !== 'string' ||
      !(await verifyTurnstileToken(turnstileToken, ip))
    ) {
      return fail(
        "We couldn't confirm you're not a bot. Please try again.",
        403
      );
    }

    const { error } = await requireSupabaseAdminClient()
      .from('contact_messages')
      .insert(parsed.data);
    if (error) throw new Error(error.message);
  } catch (err) {
    console.error(
      '[contact] Failed to save message:',
      err instanceof Error ? err.message : err
    );
    return fail('Your message could not be sent. Please try again.', 500);
  }

  return NextResponse.json({ success: true });
}

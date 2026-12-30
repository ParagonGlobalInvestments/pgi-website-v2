import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/requireAdmin';
import { requireSupabaseAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 200;

/** List contact messages, newest first. `?status=handled` or open (default). */
export async function GET(req: NextRequest) {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;

  try {
    const query = requireSupabaseAdminClient()
      .from('contact_messages')
      .select('*', { count: 'exact' });
    const handled = req.nextUrl.searchParams.get('status') === 'handled';

    const { data, count, error } = await (
      handled
        ? query.not('handled_at', 'is', null)
        : query.is('handled_at', null)
    )
      .order('created_at', { ascending: false })
      .limit(PAGE_SIZE);
    if (error) throw new Error(error.message);

    return NextResponse.json({
      success: true,
      data: { messages: data, total: count ?? data.length },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to load messages';
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

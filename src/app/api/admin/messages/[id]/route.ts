import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/requireAdmin';
import { requireSupabaseAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ id: string }> };

function fail(error: string, status: number) {
  return NextResponse.json({ success: false, error }, { status });
}

/** Mark a message handled or reopen it. Body: { handled: boolean } */
export async function PATCH(req: NextRequest, context: RouteContext) {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;

  const { id } = await context.params;
  const body = (await req.json().catch(() => null)) as {
    handled?: unknown;
  } | null;
  if (typeof body?.handled !== 'boolean') {
    return fail('handled must be true or false', 400);
  }

  try {
    const { data, error } = await requireSupabaseAdminClient()
      .from('contact_messages')
      .update({ handled_at: body.handled ? new Date().toISOString() : null })
      .eq('id', id)
      .select()
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return fail('Message not found', 404);
    return NextResponse.json({ success: true, data });
  } catch (err) {
    return fail(
      err instanceof Error ? err.message : 'Failed to update message',
      500
    );
  }
}

export async function DELETE(_req: NextRequest, context: RouteContext) {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;

  const { id } = await context.params;
  try {
    const { error } = await requireSupabaseAdminClient()
      .from('contact_messages')
      .delete()
      .eq('id', id);
    if (error) throw new Error(error.message);
    return NextResponse.json({ success: true, data: { id } });
  } catch (err) {
    return fail(
      err instanceof Error ? err.message : 'Failed to delete message',
      500
    );
  }
}

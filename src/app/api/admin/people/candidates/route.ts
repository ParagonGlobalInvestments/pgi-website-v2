import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/requireAdmin';
import { requireSupabaseAdminClient } from '@/lib/supabase/admin';
import { UNIVERSITIES } from '@/lib/constants/universities';
import type { PeopleCandidate } from '@/lib/cms/types';
import { isPeopleGroupSlug } from '../_lib';

export const dynamic = 'force-dynamic';

const MIN_QUERY_LENGTH = 2;
const MAX_RESULTS = 20;

function schoolLabel(slug: string | null): string | null {
  if (!slug) return null;
  return UNIVERSITIES.find(u => u.name === slug)?.displayName ?? slug;
}

/**
 * Admins: current members whose name matches `?q=` and who aren't already in
 * People group `?group=`.
 */
export async function GET(req: NextRequest) {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;

  const group = req.nextUrl.searchParams.get('group') ?? '';
  if (!isPeopleGroupSlug(group)) {
    return NextResponse.json(
      { success: false, error: `Invalid group: ${group}` },
      { status: 400 }
    );
  }

  const term = (req.nextUrl.searchParams.get('q') ?? '')
    .trim()
    .replace(/[%_\\]/g, m => `\\${m}`);
  if (term.length < MIN_QUERY_LENGTH) {
    return NextResponse.json({ success: true, data: [] });
  }

  try {
    const supabase = requireSupabaseAdminClient();
    const [users, existing] = await Promise.all([
      supabase
        .from('users')
        .select('id, name, school, linkedin_url')
        .eq('status', 'active')
        .ilike('name', `%${term}%`)
        .order('name')
        .limit(MAX_RESULTS * 2),
      supabase
        .from('user_public_group_memberships')
        .select('user_id')
        .eq('group_slug', group),
    ]);
    if (users.error) throw users.error;
    if (existing.error) throw existing.error;

    const inGroup = new Set(existing.data.map(row => row.user_id as string));
    const data: PeopleCandidate[] = users.data
      .filter(u => !inGroup.has(u.id))
      .slice(0, MAX_RESULTS)
      .map(u => ({
        id: u.id,
        name: u.name,
        school: schoolLabel(u.school),
        linkedin: u.linkedin_url,
      }));

    return NextResponse.json({ success: true, data });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to search members';
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

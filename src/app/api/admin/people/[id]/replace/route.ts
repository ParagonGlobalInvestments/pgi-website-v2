import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/requireAdmin';
import { requireSupabaseAdminClient } from '@/lib/supabase/admin';
import { isMembersOnlyGroup, type PeopleGroupSlug } from '@/lib/cms/types';
import { revalidatePeople } from '@/lib/cms/revalidate';
import {
  checkCurrentMember,
  getAdminPersonByExternalId,
  isMembershipSchemaError,
  parseExternalPersonId,
  toExternalPersonId,
  trimNullable,
} from '../../_lib';

export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ id: string }> };

const UNIQUE_VIOLATION = '23505';

/**
 * Hand an entry in a members-only group (e.g. an officer position) to another
 * current member. The entry keeps its title, chart placement and list order;
 * the outgoing person leaves the group, and their own profile is untouched.
 *
 * Body: `{ user_id, headshot_url?, school?, linkedin? }`. Headshot and banner
 * belong to the outgoing person, so they're replaced (or cleared), never kept.
 */
export async function POST(req: NextRequest, context: RouteContext) {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;

  try {
    const { id: externalId } = await context.params;
    const parsed = parseExternalPersonId(externalId);
    if (!parsed) {
      return NextResponse.json(
        { error: 'Invalid person id format. Expected user:<id>' },
        { status: 400 }
      );
    }

    const body = (await req.json()) as Record<string, unknown>;
    const newUserId = trimNullable(body.user_id);
    const supabase = requireSupabaseAdminClient();

    const { data: membership, error: membershipError } = await supabase
      .from('user_public_group_memberships')
      .select('id, user_id, group_slug, source_cms_person_id')
      .eq('id', parsed.membershipId)
      .maybeSingle();
    if (membershipError) throw membershipError;
    if (!membership) {
      return NextResponse.json({ error: 'Person not found' }, { status: 404 });
    }

    const groupSlug = membership.group_slug as PeopleGroupSlug;
    if (!isMembersOnlyGroup(groupSlug)) {
      return NextResponse.json(
        { error: 'Replace is only available for officers' },
        { status: 400 }
      );
    }
    if (newUserId === membership.user_id) {
      return NextResponse.json(
        { error: 'Select a different member' },
        { status: 400 }
      );
    }

    const memberError = await checkCurrentMember(supabase, newUserId);
    if (memberError || !newUserId) {
      return NextResponse.json(
        { error: memberError ?? 'Select a current member' },
        { status: 400 }
      );
    }

    const { data: newUser, error: newUserError } = await supabase
      .from('users')
      .select('name, school, linkedin_url')
      .eq('id', newUserId)
      .single();
    if (newUserError) throw newUserError;

    const { error: moveError } = await supabase
      .from('user_public_group_memberships')
      .update({ user_id: newUserId })
      .eq('id', membership.id);
    if (moveError) {
      if (moveError.code === UNIQUE_VIOLATION) {
        return NextResponse.json(
          { error: `${newUser.name} is already in this group` },
          { status: 409 }
        );
      }
      throw moveError;
    }

    const sourceFields = {
      name: newUser.name,
      school: trimNullable(body.school) ?? newUser.school,
      linkedin: trimNullable(body.linkedin) ?? newUser.linkedin_url,
      headshot_url: trimNullable(body.headshot_url),
      banner_url: null,
    };

    try {
      if (membership.source_cms_person_id) {
        const { error } = await supabase
          .from('cms_people')
          .update(sourceFields)
          .eq('id', membership.source_cms_person_id);
        if (error) throw error;
      } else {
        const { data: inserted, error } = await supabase
          .from('cms_people')
          .insert({ ...sourceFields, group_slug: groupSlug })
          .select('id')
          .single();
        if (error) throw error;
        const { error: linkError } = await supabase
          .from('user_public_group_memberships')
          .update({ source_cms_person_id: inserted.id })
          .eq('id', membership.id);
        if (linkError) throw linkError;
      }
    } catch (error) {
      // Give the position back so it never shows the new member with the
      // outgoing member's photo.
      await supabase
        .from('user_public_group_memberships')
        .update({ user_id: membership.user_id })
        .eq('id', membership.id);
      throw error;
    }

    const person = await getAdminPersonByExternalId(
      supabase,
      toExternalPersonId(membership.id)
    );
    revalidatePeople(groupSlug);
    return NextResponse.json({ success: true, data: person });
  } catch (err) {
    if (isMembershipSchemaError(err)) {
      return NextResponse.json(
        { error: 'People membership tables are unavailable.' },
        { status: 503 }
      );
    }
    const msg = err instanceof Error ? err.message : 'Failed to replace person';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

'use client';

import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { DetailPanel } from '@/components/ui/detail-panel';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import CmsImageUpload, {
  pendingImageMessage,
  type ImageUploadPending,
} from '@/components/cms/CmsImageUpload';
import CmsFormFooter from '@/components/cms/CmsFormFooter';
import { linkedInPhotoUrl } from '@/lib/cms/linkedinPhoto';
import MemberPicker, { MemberSummary } from '@/components/cms/MemberPicker';
import ChartPlacementFields from '@/components/cms/ChartPlacementFields';
import type {
  AdminCmsPerson,
  OfficerChartLevel,
  PeopleCandidate,
  PeopleGroupSlug,
} from '@/lib/cms/types';
import { PEOPLE_GROUPS } from '@/lib/cms/types';
import type { UserProgram } from '@/types';

interface PersonFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  groupSlug: PeopleGroupSlug;
  person?: AdminCmsPerson;
  onSaved: () => void;
}

export default function PersonForm({
  open,
  onOpenChange,
  groupSlug,
  person,
  onSaved,
}: PersonFormProps) {
  const [name, setName] = useState('');
  const [title, setTitle] = useState('');
  const [school, setSchool] = useState('');
  const [company, setCompany] = useState('');
  const [linkedin, setLinkedin] = useState('');
  const [headshotUrl, setHeadshotUrl] = useState('');
  const [member, setMember] = useState<PeopleCandidate | null>(null);
  const [chartLevel, setChartLevel] = useState<OfficerChartLevel | null>(null);
  const [leadsProgram, setLeadsProgram] = useState<UserProgram | null>(null);
  const [saving, setSaving] = useState(false);
  const [photoPending, setPhotoPending] = useState<ImageUploadPending>(null);

  const groupConfig = PEOPLE_GROUPS.find(g => g.slug === groupSlug);
  const fields = groupConfig?.fields || [];
  const isEditing = Boolean(person);

  // Members-only groups (officers) pick a current member instead of typing a
  // name. Their profile supplies name, school and LinkedIn, so only the
  // details missing from it are asked for. Older entries that aren't linked to
  // a current member keep the free-form fields.
  const profile: Pick<PeopleCandidate, 'name' | 'school' | 'linkedin'> | null =
    !groupConfig?.membersOnly
      ? null
      : person
        ? person.person_type === 'user'
          ? person
          : null
        : member;
  const usesMemberPicker = Boolean(groupConfig?.membersOnly) && !isEditing;
  const showName = !groupConfig?.membersOnly || (isEditing && !profile);
  const showField = (f: (typeof fields)[number]) => {
    if (!fields.includes(f)) return false;
    if (!groupConfig?.membersOnly) return true;
    if (usesMemberPicker && !member) return false;
    if (!profile) return true;
    if (f === 'school') return !profile.school;
    if (f === 'linkedin') return !profile.linkedin;
    return true;
  };
  const showPlacement =
    Boolean(groupConfig?.chartPlacement) && (!usesMemberPicker || !!member);

  useEffect(() => {
    if (open) {
      if (person) {
        setName(person.name);
        setTitle(person.title || '');
        setSchool(person.school || '');
        setCompany(person.company || '');
        setLinkedin(person.linkedin || '');
        setHeadshotUrl(person.headshot_url || '');
        setChartLevel(person.chart_level);
        setLeadsProgram(person.leads_program);
      } else {
        setName('');
        setTitle('');
        setSchool('');
        setCompany('');
        setLinkedin('');
        setHeadshotUrl('');
        setChartLevel('reports');
        setLeadsProgram(null);
      }
      setMember(null);
    }
  }, [open, person]);

  const handleAutoSaveImage = async (url: string) => {
    if (isEditing && person) {
      const patchRes = await fetch(`/api/admin/people/${person.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ headshot_url: url }),
      });
      if (!patchRes.ok) {
        toast.error(
          'Photo uploaded but failed to save — click Update to retry'
        );
        return;
      }
      toast.success('Photo saved');
      onSaved();
    }
  };

  const handleAutoClearImage = async () => {
    if (isEditing && person) {
      await fetch(`/api/admin/people/${person.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ headshot_url: null }),
      });
      onSaved();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (usesMemberPicker && !member) {
      toast.error('Select a current member');
      return;
    }
    if (showName && !name.trim()) {
      toast.error('Name is required');
      return;
    }
    const photoMessage = pendingImageMessage(photoPending, 'Headshot');
    if (photoMessage) {
      toast.error(photoMessage);
      return;
    }

    setSaving(true);
    const payload: Record<string, string | null> = { group_slug: groupSlug };
    if (showName) payload.name = name.trim();
    if (usesMemberPicker && member) payload.user_id = member.id;

    if (showField('title')) payload.title = title.trim() || null;
    if (showField('school')) payload.school = school.trim() || null;
    if (showField('company')) payload.company = company.trim() || null;
    if (showField('linkedin')) payload.linkedin = linkedin.trim() || null;
    if (showField('headshot_url')) {
      payload.headshot_url = headshotUrl.trim() || null;
    }
    if (showPlacement) {
      payload.chart_level = chartLevel;
      payload.leads_program = leadsProgram;
    }

    try {
      const url = isEditing
        ? `/api/admin/people/${person!.id}`
        : '/api/admin/people';
      const method = isEditing ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to save');
      }
      toast.success(isEditing ? 'Updated' : 'Created');
      onSaved();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DetailPanel isOpen={open} onClose={() => onOpenChange(false)}>
      <h2 className="text-base font-semibold mb-4">
        {isEditing ? 'Edit Person' : 'Add Person'}
      </h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        {usesMemberPicker ? (
          <div className="space-y-2">
            <Label htmlFor="member-search">Member *</Label>
            <MemberPicker
              groupSlug={groupSlug}
              value={member}
              onChange={setMember}
            />
          </div>
        ) : profile ? (
          <div className="space-y-2">
            <Label>Member</Label>
            <div className="rounded-md border border-gray-200 bg-gray-50 px-3 py-2">
              <MemberSummary member={profile} />
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <Label htmlFor="name">Name *</Label>
            <Input
              id="name"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Full name"
            />
          </div>
        )}

        {profile && (
          <p className="text-xs text-gray-500">
            Name, school and LinkedIn come from the member&apos;s profile. Fill
            in anything below that their profile doesn&apos;t have.
          </p>
        )}

        {showField('title') && (
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="e.g. President, VP of Finance"
            />
          </div>
        )}

        {showField('school') && (
          <div className="space-y-2">
            <Label htmlFor="school">School</Label>
            <Input
              id="school"
              value={school}
              onChange={e => setSchool(e.target.value)}
              placeholder="e.g. Columbia University"
            />
          </div>
        )}

        {showField('company') && (
          <div className="space-y-2">
            <Label htmlFor="company">Company</Label>
            <Input
              id="company"
              value={company}
              onChange={e => setCompany(e.target.value)}
              placeholder="e.g. Goldman Sachs"
            />
          </div>
        )}

        {showField('linkedin') && (
          <div className="space-y-2">
            <Label htmlFor="linkedin">LinkedIn URL</Label>
            <Input
              id="linkedin"
              value={linkedin}
              onChange={e => setLinkedin(e.target.value)}
              placeholder="https://linkedin.com/in/..."
            />
          </div>
        )}

        {showField('headshot_url') && (
          <div className="space-y-2">
            <Label>Headshot</Label>
            <CmsImageUpload
              folder="headshots"
              value={headshotUrl}
              onChange={setHeadshotUrl}
              onAutoSave={isEditing ? handleAutoSaveImage : undefined}
              onAutoClear={handleAutoClearImage}
              shape="circle"
              label="Headshot"
              crop
              onPendingChange={setPhotoPending}
            />
            {!headshotUrl &&
              groupConfig?.linkedinPhotoFallback &&
              linkedInPhotoUrl(profile?.linkedin ?? linkedin) && (
                <p className="text-xs text-gray-500">
                  Nothing uploaded, so the site shows their LinkedIn photo.
                </p>
              )}
          </div>
        )}

        {showPlacement && (
          <ChartPlacementFields
            level={chartLevel}
            program={leadsProgram}
            onLevelChange={setChartLevel}
            onProgramChange={setLeadsProgram}
          />
        )}

        <CmsFormFooter
          saving={saving}
          isEditing={isEditing}
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </DetailPanel>
  );
}

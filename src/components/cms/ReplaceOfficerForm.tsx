'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { DetailPanel } from '@/components/ui/detail-panel';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import CmsImageUpload, {
  pendingImageMessage,
  type ImageUploadPending,
} from '@/components/cms/CmsImageUpload';
import CmsFormFooter from '@/components/cms/CmsFormFooter';
import MemberPicker from '@/components/cms/MemberPicker';
import { chartPlacementLabel } from '@/components/cms/ChartPlacementFields';
import type {
  AdminCmsPerson,
  PeopleCandidate,
  PeopleGroupSlug,
} from '@/lib/cms/types';

interface ReplaceOfficerFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  groupSlug: PeopleGroupSlug;
  /** The entry being handed over. Mount with a `key` per person. */
  person: AdminCmsPerson | undefined;
  onSaved: () => void;
}

/**
 * Hand an officer's position (title, chart placement, list order) to another
 * current member. The outgoing officer leaves the group; their profile stays.
 * To add a position instead, use Add.
 */
export default function ReplaceOfficerForm({
  open,
  onOpenChange,
  groupSlug,
  person,
  onSaved,
}: ReplaceOfficerFormProps) {
  const [member, setMember] = useState<PeopleCandidate | null>(null);
  const [school, setSchool] = useState('');
  const [linkedin, setLinkedin] = useState('');
  const [headshotUrl, setHeadshotUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [photoPending, setPhotoPending] = useState<ImageUploadPending>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!person) return;
    if (!member) {
      toast.error('Select a current member');
      return;
    }
    const photoMessage = pendingImageMessage(photoPending, 'Headshot');
    if (photoMessage) {
      toast.error(photoMessage);
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/admin/people/${person.id}/replace`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: member.id,
          school: member.school ? null : school.trim() || null,
          linkedin: member.linkedin ? null : linkedin.trim() || null,
          headshot_url: headshotUrl.trim() || null,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to replace');
      }
      toast.success(`${member.name} replaced ${person.name}`);
      onSaved();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to replace');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DetailPanel isOpen={open} onClose={() => onOpenChange(false)}>
      <h2 className="text-base font-semibold mb-1">Replace officer</h2>
      {person && (
        <div className="mb-4 space-y-1 text-sm text-gray-600">
          <p>
            <span className="font-medium text-gray-900">
              {person.title || 'Untitled position'}
            </span>
            <span className="text-gray-500">
              {' · '}
              {chartPlacementLabel(person.chart_level, person.leads_program)}
            </span>
          </p>
          <p>
            {person.name} will be removed from Officers. Their member profile
            isn&apos;t changed. To add a new position instead, use Add.
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="member-search">New officer *</Label>
          <MemberPicker
            groupSlug={groupSlug}
            value={member}
            onChange={setMember}
          />
        </div>

        {member && !member.school && (
          <div className="space-y-2">
            <Label htmlFor="replace-school">School</Label>
            <Input
              id="replace-school"
              value={school}
              onChange={e => setSchool(e.target.value)}
              placeholder="e.g. Columbia University"
            />
          </div>
        )}

        {member && !member.linkedin && (
          <div className="space-y-2">
            <Label htmlFor="replace-linkedin">LinkedIn URL</Label>
            <Input
              id="replace-linkedin"
              value={linkedin}
              onChange={e => setLinkedin(e.target.value)}
              placeholder="https://linkedin.com/in/..."
            />
          </div>
        )}

        {member && (
          <div className="space-y-2">
            <Label>Headshot</Label>
            <CmsImageUpload
              folder="headshots"
              value={headshotUrl}
              onChange={setHeadshotUrl}
              shape="circle"
              label="Headshot"
              crop
              onPendingChange={setPhotoPending}
            />
          </div>
        )}

        <CmsFormFooter
          saving={saving}
          disabled={!member}
          isEditing
          submitLabel="Replace"
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </DetailPanel>
  );
}

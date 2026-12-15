'use client';

import { useState, useMemo } from 'react';
import Image from 'next/image';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { ArrowLeftRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import PersonForm from './PersonForm';
import ReplaceOfficerForm from './ReplaceOfficerForm';
import { chartPlacementLabel } from './ChartPlacementFields';
import { CmsTabLayout, type CmsColumn } from './CmsTabLayout';
import { useCmsData } from '@/hooks/useCmsData';
import type { AdminCmsPerson, PeopleGroupSlug } from '@/lib/cms/types';
import { PEOPLE_GROUPS } from '@/lib/cms/types';
import { linkedInPhotoUrl } from '@/lib/cms/linkedinPhoto';

const IMAGE_FIELDS = ['headshot_url', 'banner_url'];

function initials(name: string): string {
  return name
    .split(' ')
    .map(w => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

/**
 * The photo the site shows: the uploaded headshot or, where the site falls
 * back to it, their LinkedIn photo (marked, since nothing is uploaded).
 * Initials when neither loads.
 */
function PersonAvatar({
  person,
  linkedinFallback,
}: {
  person: AdminCmsPerson;
  linkedinFallback: boolean;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const linkedinSrc =
    !person.headshot_url && linkedinFallback
      ? linkedInPhotoUrl(person.linkedin)
      : null;
  const src = person.headshot_url ?? linkedinSrc;

  if (!src || src === failedSrc) {
    return (
      <span className="w-8 h-8 rounded-full bg-gray-200 text-gray-600 text-xs font-medium flex items-center justify-center flex-shrink-0">
        {initials(person.name)}
      </span>
    );
  }

  return (
    <span
      className="relative flex-shrink-0"
      title={linkedinSrc ? 'LinkedIn photo (no headshot uploaded)' : undefined}
    >
      <Image
        src={src}
        alt=""
        width={32}
        height={32}
        unoptimized={Boolean(linkedinSrc)}
        onError={() => setFailedSrc(src)}
        className="w-8 h-8 rounded-full object-cover"
      />
      {linkedinSrc && (
        <span className="absolute -bottom-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-sm bg-[#0A66C2] text-[8px] font-bold leading-none text-white ring-1 ring-white">
          in
          <span className="sr-only"> LinkedIn photo, no headshot uploaded</span>
        </span>
      )}
    </span>
  );
}

export default function PeopleTab() {
  const [groupSlug, setGroupSlug] = useState<PeopleGroupSlug>('officers');
  const [formOpen, setFormOpen] = useState(false);
  const [editingPerson, setEditingPerson] = useState<
    AdminCmsPerson | undefined
  >(undefined);

  const [replacingPerson, setReplacingPerson] = useState<
    AdminCmsPerson | undefined
  >(undefined);

  const groupConfig = PEOPLE_GROUPS.find(g => g.slug === groupSlug);

  const { items, loading, refetch, handleDragEnd, handleDelete, sensors } =
    useCmsData<AdminCmsPerson>({
      endpoint: '/api/admin/people',
      sortBy: 'sort_order',
      query: `group=${groupSlug}`,
    });

  const getDetailValue = (person: AdminCmsPerson): string => {
    if (!groupConfig) return '';
    const fields = groupConfig.fields.filter(
      f => f !== 'linkedin' && !IMAGE_FIELDS.includes(f)
    );
    const parts: string[] = [];
    for (const f of fields) {
      const val = person[f];
      if (val) parts.push(val);
    }
    if (groupConfig.chartPlacement) {
      parts.push(chartPlacementLabel(person.chart_level, person.leads_program));
    }
    return parts.join(' / ') || '--';
  };

  const getDetailHeader = (): string => {
    if (!groupConfig) return 'Details';
    const fields = groupConfig.fields.filter(
      f => f !== 'linkedin' && !IMAGE_FIELDS.includes(f)
    );
    if (fields.length === 0) return 'Details';
    const labels: Record<string, string> = {
      title: 'Title',
      school: 'School',
      company: 'Company',
    };
    const headers = fields.map(f => labels[f] || f);
    if (groupConfig.chartPlacement) headers.push('Org chart');
    return headers.join(' / ');
  };

  const columns: CmsColumn<AdminCmsPerson>[] = useMemo(
    () => [
      {
        header: 'Name',
        render: person => (
          <div className="flex items-center gap-3">
            <PersonAvatar
              person={person}
              linkedinFallback={Boolean(groupConfig?.linkedinPhotoFallback)}
            />
            <div className="min-w-0">
              <span className="font-medium">{person.name}</span>
              <span className="block sm:hidden text-xs text-gray-500 mt-0.5">
                {getDetailValue(person)}
              </span>
            </div>
          </div>
        ),
      },
      {
        header: getDetailHeader(),
        className: 'hidden sm:table-cell',
        render: person => (
          <span className="text-gray-600">{getDetailValue(person)}</span>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [groupConfig]
  );

  const groupSelector = (
    <Select
      value={groupSlug}
      onValueChange={v => setGroupSlug(v as PeopleGroupSlug)}
    >
      <SelectTrigger className="w-56 h-8 text-sm">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {PEOPLE_GROUPS.map(g => (
          <SelectItem key={g.slug} value={g.slug}>
            {g.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  return (
    <div className="mt-4">
      <CmsTabLayout
        items={items}
        loading={loading}
        count={items.length}
        noun={['member', 'members']}
        columns={columns}
        headerLeft={groupSelector}
        onAdd={() => {
          setEditingPerson(undefined);
          setFormOpen(true);
        }}
        onEdit={person => {
          setEditingPerson(person);
          setFormOpen(true);
        }}
        onDelete={person => handleDelete(person, person.name)}
        onDragEnd={handleDragEnd}
        sensors={sensors}
        emptyMessage="No people in this group yet."
        itemLabel={person => person.name}
        rowActions={
          groupConfig?.membersOnly
            ? person => (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 sm:h-8 sm:w-8"
                  aria-label={`Replace ${person.name}`}
                  title="Replace with another member"
                  onClick={() => setReplacingPerson(person)}
                >
                  <ArrowLeftRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </Button>
              )
            : undefined
        }
      />

      <ReplaceOfficerForm
        key={`replace-${replacingPerson?.id ?? 'none'}`}
        open={Boolean(replacingPerson)}
        onOpenChange={o => {
          if (!o) setReplacingPerson(undefined);
        }}
        groupSlug={groupSlug}
        person={replacingPerson}
        onSaved={() => {
          setReplacingPerson(undefined);
          refetch();
        }}
      />

      <PersonForm
        key={editingPerson?.id ?? 'new'}
        open={formOpen}
        onOpenChange={setFormOpen}
        groupSlug={groupSlug}
        person={editingPerson}
        onSaved={() => {
          setFormOpen(false);
          refetch();
        }}
      />
    </div>
  );
}

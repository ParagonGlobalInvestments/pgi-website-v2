/**
 * CMS Types — Content Management System for the PGI public site
 */

import type { UserProgram } from '@/types';

export type PeopleGroupSlug =
  | 'officers'
  | 'alumni-board'
  | 'founders'
  | 'chapter-founders'
  | 'investment-committee'
  | 'portfolio-managers'
  | 'value-analysts'
  | 'quant-research-committee'
  | 'quant-analysts'
  | 'recruitment-team';

export interface CmsPerson {
  id: string;
  group_slug: PeopleGroupSlug;
  name: string;
  title: string | null;
  school: string | null;
  company: string | null;
  linkedin: string | null;
  headshot_url: string | null;
  banner_url: string | null;
  /** Officers only: row on the portal org chart; null = listed separately. */
  chart_level: OfficerChartLevel | null;
  /** Officers only: the program whose pod section names this person. */
  leads_program: UserProgram | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

/** An officer's row on the portal org chart. */
export type OfficerChartLevel = 'top' | 'reports';

export function parseChartLevel(value: unknown): OfficerChartLevel | null {
  return value === 'top' || value === 'reports' ? value : null;
}

export function parseLeadsProgram(value: unknown): UserProgram | null {
  return value === 'value' || value === 'quant' ? value : null;
}

export interface CmsRecruitment {
  id: string;
  key: string;
  value: string;
  updated_at: string;
}

export interface CmsStatistic {
  id: string;
  key: string;
  label: string;
  value: string;
  sort_order: number;
  updated_at: string;
}

export interface CmsTimelineEvent {
  id: string;
  title: string;
  description: string;
  event_date: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export type SponsorType = 'sponsor' | 'partner';

export interface CmsSponsor {
  id: string;
  type: SponsorType;
  name: string;
  display_name: string;
  website: string | null;
  image_path: string | null;
  description: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export type ResourceTabId = 'general' | 'value' | 'quant';
export type ResourceType = 'pdf' | 'doc' | 'sheet' | 'folder' | 'link';

export interface CmsResource {
  id: string;
  title: string;
  description: string;
  url: string;
  link_url: string;
  type: ResourceType;
  tab_id: ResourceTabId;
  section: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

/** Group metadata for the People tab UI */
export const PEOPLE_GROUPS: {
  slug: PeopleGroupSlug;
  label: string;
  /**
   * Only current (active) members can be added, picked from the member
   * directory. Name, school and LinkedIn come from their profile.
   */
  membersOnly?: boolean;
  /** Entries have org chart placement (row and program led). */
  chartPlacement?: boolean;
  /** With no headshot uploaded, the site shows their LinkedIn photo. */
  linkedinPhotoFallback?: boolean;
  fields: (
    | 'title'
    | 'school'
    | 'company'
    | 'linkedin'
    | 'headshot_url'
    | 'banner_url'
  )[];
}[] = [
  {
    slug: 'officers',
    label: 'Officers',
    membersOnly: true,
    chartPlacement: true,
    linkedinPhotoFallback: true,
    fields: ['title', 'school', 'linkedin', 'headshot_url', 'banner_url'],
  },
  {
    slug: 'alumni-board',
    label: 'Alumni Board',
    fields: ['company', 'linkedin'],
  },
  { slug: 'founders', label: 'Founders', fields: ['school', 'linkedin'] },
  {
    slug: 'chapter-founders',
    label: 'Chapter Founders',
    fields: ['school', 'linkedin'],
  },
  {
    slug: 'investment-committee',
    label: 'Investment Committee',
    fields: ['school', 'linkedin'],
  },
  {
    slug: 'portfolio-managers',
    label: 'Portfolio Managers',
    fields: ['school', 'linkedin'],
  },
  { slug: 'value-analysts', label: 'Value Analysts', fields: ['school'] },
  {
    slug: 'quant-research-committee',
    label: 'Quant Research Committee',
    fields: ['school', 'linkedin'],
  },
  { slug: 'quant-analysts', label: 'Quant Analysts', fields: ['school'] },
  {
    slug: 'recruitment-team',
    label: 'Recruitment Team',
    fields: ['title', 'school', 'linkedin'],
  },
];

export function isMembersOnlyGroup(slug: PeopleGroupSlug): boolean {
  return PEOPLE_GROUPS.some(g => g.slug === slug && g.membersOnly);
}

export function hasChartPlacement(slug: PeopleGroupSlug): boolean {
  return PEOPLE_GROUPS.some(g => g.slug === slug && g.chartPlacement);
}

/** A current member who can be added to a members-only People group. */
export interface PeopleCandidate {
  id: string;
  name: string;
  /** Display name of the member's school, if any. */
  school: string | null;
  linkedin: string | null;
}

/** Who a People entry belongs to, as returned by `/api/admin/people`. */
export type AdminPersonType = 'user' | 'alumni';

export interface AdminCmsPerson extends CmsPerson {
  person_type: AdminPersonType;
  user_id: string | null;
  source_cms_person_id: string | null;
}

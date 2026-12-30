/**
 * Portal sidebar constants
 */
import type { PortalNavItem } from './types';

export const SCHOOL_LABELS: Record<string, string> = {
  brown: 'Brown',
  columbia: 'Columbia',
  cornell: 'Cornell',
  nyu: 'NYU',
  princeton: 'Princeton',
  uchicago: 'UChicago',
  upenn: 'UPenn',
  yale: 'Yale',
};

export const ROLE_LABELS: Record<string, string> = {
  admin: 'Admin',
  committee: 'Committee',
  pm: 'PM',
  analyst: 'Analyst',
};

export const PROGRAM_LABELS: Record<string, string> = {
  value: 'Value',
  quant: 'Quant',
};

export const NAV_ITEMS: PortalNavItem[] = [
  {
    id: 'home',
    href: '/portal',
    label: 'Home',
    icon: 'Home',
    adminOnly: false,
  },
  {
    id: 'directory',
    href: '/portal/directory',
    label: 'Directory',
    icon: 'Users',
    adminOnly: false,
  },
  {
    id: 'alumni',
    href: '/portal/alumni',
    label: 'Alumni',
    icon: 'BookUser',
    adminOnly: false,
  },
  {
    id: 'org-chart',
    href: '/portal/org-chart',
    label: 'Org Chart',
    icon: 'Network',
    adminOnly: false,
  },
  {
    id: 'resources',
    href: '/portal/resources',
    label: 'Resources',
    icon: 'FolderOpen',
    adminOnly: false,
  },
  {
    id: 'content',
    href: '/portal/content',
    label: 'Content',
    icon: 'PenSquare',
    adminOnly: true,
  },
  {
    id: 'messages',
    href: '/portal/messages',
    label: 'Messages',
    icon: 'Inbox',
    adminOnly: true,
  },
  {
    id: 'observability',
    href: '/portal/observability',
    label: 'Analytics',
    icon: 'BarChart3',
    adminOnly: true,
  },
  {
    id: 'graduation',
    href: '/portal/graduation',
    label: 'Graduation',
    icon: 'GraduationCap',
    adminOnly: true,
  },
];

export const SETTINGS_NAV_ITEM: PortalNavItem = {
  id: 'settings',
  href: '/portal/settings',
  label: 'Settings',
  icon: 'Settings',
  adminOnly: false,
};

// Empty on preview builds (see next.config.mjs), meaning "this origin".
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? 'https://paragoninvestments.org';

export const SIDEBAR_VARIANTS = {
  expanded: { width: '14rem', backgroundColor: '#00172B' },
  collapsed: { width: '4.5rem', backgroundColor: '#00172B' },
};

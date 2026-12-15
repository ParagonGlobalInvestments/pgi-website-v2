import { buildLeadership } from './org-chart';
import type { CmsPerson } from '@/lib/cms/types';

let nextId = 0;

function officer(overrides: Partial<CmsPerson>): CmsPerson {
  nextId += 1;
  return {
    id: `o${nextId}`,
    group_slug: 'officers',
    name: `Officer ${nextId}`,
    title: null,
    school: null,
    company: null,
    linkedin: null,
    headshot_url: null,
    banner_url: null,
    chart_level: null,
    leads_program: null,
    sort_order: nextId,
    created_at: '',
    updated_at: '',
    ...overrides,
  };
}

const titles = (seats: { title: string | null }[]) => seats.map(s => s.title);
const names = (seat: { people: { name: string }[] }) =>
  seat.people.map(p => p.name);

describe('buildLeadership', () => {
  it('places officers by chart level, keeping list order', () => {
    const chart = buildLeadership([
      officer({ title: 'CTO', chart_level: 'reports' }),
      officer({ title: 'President', chart_level: 'top' }),
      officer({ title: 'CIO', chart_level: 'reports' }),
      officer({ title: 'VP of Finance' }),
    ]);

    expect(titles(chart.top)).toEqual(['President']);
    expect(titles(chart.reports)).toEqual(['CTO', 'CIO']);
    expect(titles(chart.other)).toEqual(['VP of Finance']);
  });

  it('accepts any title, with no fixed seats', () => {
    const chart = buildLeadership([
      officer({ title: 'Chief Vibes Officer', chart_level: 'top' }),
    ]);

    expect(titles(chart.top)).toEqual(['Chief Vibes Officer']);
    expect(chart.reports).toEqual([]);
  });

  it('puts co-holders of a title on one card', () => {
    const chart = buildLeadership([
      officer({ name: 'Ada', title: 'Co-President', chart_level: 'top' }),
      officer({ name: 'Bo', title: ' co-president ', chart_level: 'top' }),
    ]);

    expect(chart.top).toHaveLength(1);
    expect(names(chart.top[0])).toEqual(['Ada', 'Bo']);
  });

  it('gives each untitled officer their own card', () => {
    const chart = buildLeadership([officer({}), officer({ title: '  ' })]);

    expect(chart.other).toHaveLength(2);
    expect(new Set(chart.other.map(s => s.key)).size).toBe(2);
  });

  it('collects program leads at any chart level', () => {
    const chart = buildLeadership([
      officer({
        name: 'Val',
        title: 'COO (Value)',
        chart_level: 'reports',
        leads_program: 'value',
      }),
      officer({
        name: 'Quinn',
        title: 'Head of Quant',
        leads_program: 'quant',
      }),
    ]);

    expect(titles(chart.programLeads.value)).toEqual(['COO (Value)']);
    expect(names(chart.programLeads.quant[0])).toEqual(['Quinn']);
    expect(titles(chart.other)).toEqual(['Head of Quant']);
  });
});

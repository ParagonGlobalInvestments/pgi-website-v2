'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  searchQuery,
  searchView,
  type SearchResults,
} from '@/components/org-chart/addPersonSearch';
import { UNIVERSITIES } from '@/lib/constants/universities';
import type { PeopleCandidate, PeopleGroupSlug } from '@/lib/cms/types';

interface MemberPickerProps {
  groupSlug: PeopleGroupSlug;
  value: PeopleCandidate | null;
  onChange: (member: PeopleCandidate | null) => void;
}

/** Search current members not already in `groupSlug` and pick one. */
export default function MemberPicker({
  groupSlug,
  value,
  onChange,
}: MemberPickerProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResults<PeopleCandidate>>(null);
  const view = searchView(query, results);

  useEffect(() => {
    const q = searchQuery(query);
    if (value || q === null) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/admin/people/candidates?group=${encodeURIComponent(
            groupSlug
          )}&q=${encodeURIComponent(q)}`,
          { signal: controller.signal }
        );
        const json = await res.json();
        setResults(
          json.success
            ? { query: q, status: 'found', candidates: json.data }
            : { query: q, status: 'failed' }
        );
      } catch {
        if (!controller.signal.aborted) {
          setResults({ query: q, status: 'failed' });
        }
      }
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [groupSlug, query, value]);

  if (value) {
    return (
      <div className="flex items-start justify-between gap-3 rounded-md border border-gray-200 bg-gray-50 px-3 py-2">
        <MemberSummary member={value} />
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => {
            setQuery('');
            setResults(null);
            onChange(null);
          }}
        >
          Change
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <input
        id="member-search"
        autoFocus
        value={query}
        onChange={e => setQuery(e.target.value)}
        placeholder="Search current members by name…"
        aria-label="Search current members"
        autoComplete="off"
        className="w-full rounded-md border border-gray-200 px-3 py-2 text-sm outline-none focus:border-navy-accent"
      />
      <ul
        aria-busy={
          view.kind === 'searching' || (view.kind === 'results' && view.stale)
        }
        className={`max-h-60 overflow-y-auto transition-opacity ${
          view.kind === 'results' && view.stale ? 'opacity-60' : ''
        }`}
      >
        {view.kind === 'hint' ? (
          <li className="py-2 text-sm text-gray-400">
            Type at least two letters
          </li>
        ) : view.kind === 'searching' ? (
          <li className="py-2 text-sm text-gray-400">Searching…</li>
        ) : view.kind === 'error' ? (
          <li className="py-2 text-sm text-red-600">
            Search failed. Try again.
          </li>
        ) : view.candidates.length === 0 ? (
          <li className="py-2 text-sm text-gray-400">
            No current members found who aren&apos;t already in this group
          </li>
        ) : (
          view.candidates.map(c => (
            <li key={c.id}>
              <button
                type="button"
                disabled={view.stale}
                onClick={() => onChange(c)}
                className="w-full rounded-md px-2 py-2 text-left text-sm text-gray-900 hover:bg-gray-50 disabled:cursor-wait"
              >
                {c.name}
                {c.school && (
                  <span className="ml-1.5 text-xs text-gray-500">
                    {c.school}
                  </span>
                )}
              </button>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}

/** Name, school and LinkedIn as they appear on a member's profile. */
export function MemberSummary({
  member,
}: {
  member: Pick<PeopleCandidate, 'name' | 'school' | 'linkedin'>;
}) {
  const school =
    UNIVERSITIES.find(u => u.name === member.school)?.displayName ??
    member.school;
  return (
    <div className="min-w-0 text-sm">
      <p className="font-medium text-gray-900">{member.name}</p>
      {school && <p className="text-gray-600">{school}</p>}
      {member.linkedin && (
        <a
          href={member.linkedin}
          target="_blank"
          rel="noopener noreferrer"
          className="block truncate text-xs text-blue-600 hover:underline"
        >
          {member.linkedin}
        </a>
      )}
    </div>
  );
}

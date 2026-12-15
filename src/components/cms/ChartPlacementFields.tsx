'use client';

import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { OfficerChartLevel } from '@/lib/cms/types';
import type { UserProgram } from '@/types';

const NONE = 'none';

export const CHART_LEVEL_LABELS: Record<
  OfficerChartLevel | typeof NONE,
  string
> = {
  top: 'Top of chart',
  reports: 'Reports to top',
  none: 'Listed separately',
};

const PROGRAM_LABELS: Record<UserProgram | typeof NONE, string> = {
  value: 'Value pods',
  quant: 'Systematic pods',
  none: 'None',
};

/** One-line summary, e.g. "Reports to top · leads Value pods". */
export function chartPlacementLabel(
  level: OfficerChartLevel | null,
  program: UserProgram | null
): string {
  const parts = [CHART_LEVEL_LABELS[level ?? NONE]];
  if (program) parts.push(`leads ${PROGRAM_LABELS[program]}`);
  return parts.join(' · ');
}

interface ChartPlacementFieldsProps {
  level: OfficerChartLevel | null;
  program: UserProgram | null;
  onLevelChange: (level: OfficerChartLevel | null) => void;
  onProgramChange: (program: UserProgram | null) => void;
}

/** Where an officer appears on the portal org chart. */
export default function ChartPlacementFields({
  level,
  program,
  onLevelChange,
  onProgramChange,
}: ChartPlacementFieldsProps) {
  return (
    <fieldset className="space-y-3 rounded-md border border-gray-200 px-3 pb-3 pt-2">
      <legend className="px-1 text-sm font-medium">Org chart</legend>
      <div className="space-y-2">
        <Label htmlFor="chart-level">Placement</Label>
        <Select
          value={level ?? NONE}
          onValueChange={v =>
            onLevelChange(v === NONE ? null : (v as OfficerChartLevel))
          }
        >
          <SelectTrigger id="chart-level" className="h-9 text-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(['top', 'reports', NONE] as const).map(v => (
              <SelectItem key={v} value={v}>
                {CHART_LEVEL_LABELS[v]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="leads-program">Leads pods</Label>
        <Select
          value={program ?? NONE}
          onValueChange={v =>
            onProgramChange(v === NONE ? null : (v as UserProgram))
          }
        >
          <SelectTrigger id="leads-program" className="h-9 text-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(['value', 'quant', NONE] as const).map(v => (
              <SelectItem key={v} value={v}>
                {PROGRAM_LABELS[v]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <p className="text-xs text-gray-500">
        People with the same title share a card. Left-to-right order follows the
        order of this list.
      </p>
    </fieldset>
  );
}

/**
 * Kartu ringkasan statistik task (M6 Fase C, US-G2).
 * Presentasional: dipakai panel workspace dan Dashboard.
 */

import { HugeiconsIcon } from '@hugeicons/react';
import {
  Alert02Icon,
  ChartColumnIcon,
  CheckmarkCircle02Icon,
  Task01Icon,
} from '@hugeicons/core-free-icons';
import { Card, CardContent } from '@/components/ui/card';
import { formatAnalyticsCount, progressAriaLabel } from '@/lib/utils/analyticsUi';
import type { TaskStats } from '@/lib/utils/analytics';

interface StatSummaryCardsProps {
  summary: TaskStats;
  /** Ditampilkan di Dashboard: jumlah workspace yang diringkas. */
  workspaceCount?: number;
}

export function StatSummaryCards({ summary, workspaceCount }: StatSummaryCardsProps) {
  const percent = Math.min(100, Math.max(0, summary.percentDone));

  return (
    <div className="min-w-0 space-y-2">
      {workspaceCount !== undefined && (
        <p className="text-xs text-muted-foreground">
          Ringkasan {formatAnalyticsCount(workspaceCount)} workspace
        </p>
      )}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card size="sm">
          <CardContent className="space-y-1">
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <HugeiconsIcon icon={Task01Icon} className="size-3.5 shrink-0" />
              Total Task
            </p>
            <p className="font-mono text-xl font-semibold tabular-nums">
              {formatAnalyticsCount(summary.total)}
            </p>
          </CardContent>
        </Card>

        <Card size="sm">
          <CardContent className="space-y-1">
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <HugeiconsIcon icon={CheckmarkCircle02Icon} className="size-3.5 shrink-0" />
              Selesai
            </p>
            <p className="font-mono text-xl font-semibold tabular-nums">
              {formatAnalyticsCount(summary.done)}
            </p>
          </CardContent>
        </Card>

        <Card size="sm">
          <CardContent className="space-y-1">
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <HugeiconsIcon icon={Alert02Icon} className="size-3.5 shrink-0" />
              Terlambat
            </p>
            <p className="font-mono text-xl font-semibold tabular-nums">
              {formatAnalyticsCount(summary.overdue)}
            </p>
          </CardContent>
        </Card>

        <Card size="sm">
          <CardContent className="space-y-1">
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <HugeiconsIcon icon={ChartColumnIcon} className="size-3.5 shrink-0" />
              Persentase Selesai
            </p>
            <p className="font-mono text-xl font-semibold tabular-nums">{percent}%</p>
            <div
              role="progressbar"
              aria-label={progressAriaLabel('Persentase selesai', percent)}
              aria-valuenow={percent}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
            >
              <div
                className="h-full rounded-full bg-primary motion-safe:transition-[width] motion-safe:duration-150"
                style={{ width: `${percent}%` }}
              />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

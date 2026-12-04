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
import { cn } from '@/lib/utils';
import type { TaskStats } from '@/lib/utils/analytics';

interface StatSummaryCardsProps {
  summary: TaskStats;
  /** Ditampilkan di Dashboard: jumlah workspace yang diringkas. */
  workspaceCount?: number;
}

export function StatSummaryCards({ summary, workspaceCount }: StatSummaryCardsProps) {
  const percent = Math.min(100, Math.max(0, summary.percentDone));

  return (
    <div className="min-w-0 space-y-3">
      {workspaceCount !== undefined && (
        <p className="text-xs font-medium text-muted-foreground">
          Ringkasan {formatAnalyticsCount(workspaceCount)} workspace
        </p>
      )}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card
          size="sm"
          className="h-full border-0 bg-[image:var(--brand-gradient)] text-white shadow-sm shadow-primary/20"
        >
          <CardContent className="flex h-full flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-white/90">Total Task</span>
              <span className="inline-flex size-7 items-center justify-center rounded-lg bg-white/15 text-white">
                <HugeiconsIcon icon={Task01Icon} className="size-4 shrink-0" />
              </span>
            </div>
            <p className="font-mono text-2xl font-bold tabular-nums tracking-tight">
              {formatAnalyticsCount(summary.total)}
            </p>
          </CardContent>
        </Card>

        <Card size="sm" className="h-full">
          <CardContent className="flex h-full flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground">Selesai</span>
              <span className="inline-flex size-7 items-center justify-center rounded-lg bg-emerald-500/12 text-emerald-700 dark:text-emerald-400">
                <HugeiconsIcon icon={CheckmarkCircle02Icon} className="size-4 shrink-0" />
              </span>
            </div>
            <p className="font-mono text-2xl font-bold tabular-nums tracking-tight text-foreground">
              {formatAnalyticsCount(summary.done)}
            </p>
          </CardContent>
        </Card>

        <Card size="sm" className="h-full">
          <CardContent className="flex h-full flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground">Terlambat</span>
              <span
                className={cn(
                  'inline-flex size-7 items-center justify-center rounded-lg',
                  summary.overdue > 0
                    ? 'bg-destructive/12 text-destructive'
                    : 'bg-muted text-muted-foreground',
                )}
              >
                <HugeiconsIcon icon={Alert02Icon} className="size-4 shrink-0" />
              </span>
            </div>
            <p
              className={cn(
                'font-mono text-2xl font-bold tabular-nums tracking-tight',
                summary.overdue > 0 ? 'text-destructive' : 'text-foreground',
              )}
            >
              {formatAnalyticsCount(summary.overdue)}
            </p>
          </CardContent>
        </Card>

        <Card size="sm" className="h-full">
          <CardContent className="flex h-full flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground">Progres</span>
              <span className="inline-flex size-7 items-center justify-center rounded-lg bg-accent text-primary">
                <HugeiconsIcon icon={ChartColumnIcon} className="size-4 shrink-0" />
              </span>
            </div>
            <div className="space-y-1.5">
              <p className="font-mono text-2xl font-bold tabular-nums tracking-tight text-foreground">
                {percent}%
              </p>
              <div
                role="progressbar"
                aria-label={progressAriaLabel('Persentase selesai', percent)}
                aria-valuenow={percent}
                aria-valuemin={0}
                aria-valuemax={100}
                className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
              >
                <div
                  className="h-full rounded-full bg-[image:var(--brand-gradient)] motion-safe:transition-[width] motion-safe:duration-200"
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

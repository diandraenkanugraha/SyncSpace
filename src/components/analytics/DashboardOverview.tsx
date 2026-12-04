/**
 * Ringkasan Dashboard lintas workspace (M6 Fase C, US-G2, US-F1).
 * Memuat GET /api/dashboard lewat fetch dengan AbortController.
 * Menampilkan ringkasan statistik dan 5 deadline terdekat milik pengguna.
 */

'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Alert02Icon,
  CheckmarkCircle02Icon,
  Clock01Icon,
} from '@hugeicons/core-free-icons';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { StatSummaryCards } from '@/components/analytics/StatSummaryCards';
import { ProgressRing } from '@/components/analytics/ProgressRing';
import { formatDeadline } from '@/lib/utils/deadline';
import { analyticsErrorMessage } from '@/lib/utils/analyticsUi';
import { cn } from '@/lib/utils';
import type { DashboardAnalytics } from '@/services/AnalyticsService';

interface PanelError {
  message: string;
}

type DashboardResponse =
  | { ok: true; data: DashboardAnalytics }
  | { ok: false; error?: { code?: string } };

export function DashboardOverview() {
  const [data, setData] = useState<DashboardAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<PanelError | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadDashboard() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch('/api/dashboard', { signal: controller.signal });
        if (controller.signal.aborted) return;

        if (!res.ok) {
          setData(null);
          setError({ message: analyticsErrorMessage(res.status) });
          return;
        }

        const json: DashboardResponse = await res.json();
        if (controller.signal.aborted) return;

        if (!json.ok) {
          setData(null);
          setError({ message: analyticsErrorMessage(res.status) });
          return;
        }

        setData(json.data);
      } catch {
        if (!controller.signal.aborted) {
          setData(null);
          setError({ message: analyticsErrorMessage(0) });
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadDashboard();
    return () => controller.abort();
  }, [refreshKey]);

  function retryLoad() {
    setRefreshKey((key) => key + 1);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg font-semibold">
          <HugeiconsIcon icon={Clock01Icon} className="size-5" />
          <h2>Ringkasan Task</h2>
        </CardTitle>
        <CardDescription className="text-sm">
          Ringkasan task dan deadline milik Anda di semua workspace.
        </CardDescription>
      </CardHeader>

      <CardContent>
        {loading ? (
          <div className="space-y-4" role="status">
            <span className="sr-only">Memuat ringkasan…</span>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Skeleton className="h-20 w-full rounded-lg" />
              <Skeleton className="h-20 w-full rounded-lg" />
              <Skeleton className="h-20 w-full rounded-lg" />
              <Skeleton className="h-20 w-full rounded-lg" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-14 w-full rounded-lg" />
              <Skeleton className="h-14 w-full rounded-lg" />
            </div>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border px-6 py-8 text-center">
            <HugeiconsIcon icon={Alert02Icon} className="size-8 text-muted-foreground" />
            <p className="text-sm font-medium">Ringkasan gagal dimuat</p>
            <p className="text-sm text-muted-foreground">{error.message}</p>
            <Button type="button" variant="outline" className="mt-2 h-10" onClick={retryLoad}>
              Coba lagi
            </Button>
          </div>
        ) : data ? (
          <div className="space-y-5">
            <StatSummaryCards
              summary={data.summary}
              workspaceCount={data.summary.workspaceCount}
            />

            <div className="grid gap-4 lg:grid-cols-[1fr_250px]">
              <div className="space-y-3 rounded-[16px] border border-border bg-secondary/35 p-4">
                <h3 className="font-heading text-sm font-semibold">Deadline terdekat</h3>
                {data.upcomingDeadlines.length === 0 ? (
                  <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border bg-card/60 px-6 py-8 text-center">
                    <HugeiconsIcon
                      icon={CheckmarkCircle02Icon}
                      className="size-8 text-muted-foreground"
                    />
                    <p className="text-sm font-medium">Tidak ada deadline terdekat</p>
                    <p className="text-xs text-muted-foreground">
                      Semua task Anda sedang aman. Deadline baru akan muncul di sini.
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y divide-border rounded-xl border border-border bg-card px-2">
                    {data.upcomingDeadlines.map((item) => (
                      <li key={item.taskId}>
                        <Link
                          href={`/boards/${item.boardId}`}
                          className="flex min-h-10 flex-col gap-1 rounded-lg px-2.5 py-2.5 transition-colors hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                        >
                          <span className="min-w-0">
                            <span className="block break-words text-sm font-medium">
                              {item.title}
                            </span>
                            <span className="block text-xs text-muted-foreground">
                              {item.boardName} &middot; {item.workspaceName}
                            </span>
                          </span>
                          <span className="flex shrink-0 flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                            {formatDeadline(item.dueDate, new Date())}
                            {item.status !== 'none' && (
                              <Badge
                                variant="outline"
                                className={cn(
                                  'font-medium',
                                  item.status === 'overdue' &&
                                    'border-red-600/50 bg-red-600/10 text-red-800 dark:border-red-500/50 dark:bg-red-500/15 dark:text-red-400',
                                  item.status === 'soon' &&
                                    'border-amber-600/50 bg-amber-500/15 text-amber-800 dark:border-amber-500/50 dark:bg-amber-500/15 dark:text-amber-400',
                                )}
                              >
                                {item.status === 'overdue' ? 'Terlambat' : 'Segera'}
                              </Badge>
                            )}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="flex flex-col items-center justify-center gap-3 rounded-[16px] border border-border bg-secondary/35 p-4">
                <h3 className="font-heading text-sm font-semibold">Progres Tim</h3>
                <ProgressRing
                  percentDone={data.summary.percentDone}
                  done={data.summary.done}
                  total={data.summary.total}
                />
              </div>
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

/**
 * Panel analytics workspace (M6 Fase C, US-G2).
 * Memuat GET /api/workspaces/:id/analytics lewat fetch dengan AbortController.
 * Menampilkan ringkasan, jumlah task per kolom (selalu), dan grafik batang.
 * Activity log workspace sudah ditampilkan ActivityFeed, jadi tidak diulang di sini.
 */

'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { HugeiconsIcon } from '@hugeicons/react';
import { Analytics01Icon } from '@hugeicons/core-free-icons';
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
import { TasksByColumnChart } from '@/components/analytics/TasksByColumnChart';
import { analyticsErrorMessage, formatAnalyticsCount } from '@/lib/utils/analyticsUi';
import type { WorkspaceAnalytics } from '@/services/AnalyticsService';

interface WorkspaceAnalyticsPanelProps {
  workspaceId: string;
}

interface PanelError {
  notFound: boolean;
  message: string;
}

type AnalyticsResponse =
  | { ok: true; data: WorkspaceAnalytics }
  | { ok: false; error?: { code?: string } };

export function WorkspaceAnalyticsPanel({ workspaceId }: WorkspaceAnalyticsPanelProps) {
  const [data, setData] = useState<WorkspaceAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<PanelError | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadAnalytics() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/workspaces/${workspaceId}/analytics`, {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;

        if (!res.ok) {
          setData(null);
          setError({
            notFound: res.status === 404,
            message: analyticsErrorMessage(res.status),
          });
          return;
        }

        const json: AnalyticsResponse = await res.json();
        if (controller.signal.aborted) return;

        if (!json.ok) {
          setData(null);
          setError({ notFound: false, message: analyticsErrorMessage(res.status) });
          return;
        }

        setData(json.data);
      } catch {
        if (!controller.signal.aborted) {
          setData(null);
          setError({ notFound: false, message: analyticsErrorMessage(0) });
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadAnalytics();
    return () => controller.abort();
  }, [workspaceId, refreshKey]);

  function retryLoad() {
    setRefreshKey((key) => key + 1);
  }

  return (
    <Card className="relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-[image:var(--brand-gradient)]">
      <CardHeader className="space-y-1">
        <CardTitle>
          <h2 className="font-heading flex items-center gap-2 text-lg font-semibold">
            <HugeiconsIcon icon={Analytics01Icon} className="size-5 shrink-0" />
            Analytics Workspace
          </h2>
        </CardTitle>
        <CardDescription className="text-sm">
          Statistik task dari seluruh board di workspace ini.
        </CardDescription>
      </CardHeader>

      <CardContent>
        {loading ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Skeleton className="h-20 w-full rounded-lg" />
              <Skeleton className="h-20 w-full rounded-lg" />
              <Skeleton className="h-20 w-full rounded-lg" />
              <Skeleton className="h-20 w-full rounded-lg" />
            </div>
            <Skeleton className="h-48 w-full rounded-lg" />
          </div>
        ) : error ? (
          <div className="space-y-3 rounded-lg border border-dashed border-border p-6 text-center">
            <p className="text-sm text-muted-foreground">{error.message}</p>
            <div className="flex flex-wrap justify-center gap-2">
              {error.notFound ? (
                <Button asChild variant="outline" className="h-10">
                  <Link href="/workspaces">Kembali ke Daftar Workspace</Link>
                </Button>
              ) : (
                <Button type="button" variant="outline" className="h-10" onClick={retryLoad}>
                  Coba lagi
                </Button>
              )}
            </div>
          </div>
        ) : data ? (
          <div className="space-y-5">
            <StatSummaryCards summary={data.summary} />

            {data.summary.total === 0 && (
              <p className="rounded-xl border border-dashed border-border bg-secondary/25 p-4 text-center text-xs text-muted-foreground">
                Belum ada task di workspace ini.
              </p>
            )}

            <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
              <div className="space-y-3 rounded-[16px] border border-border bg-secondary/35 p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-heading text-sm font-semibold">Distribusi Task per Kolom</h3>
                  <span className="text-xs text-muted-foreground">
                    {formatAnalyticsCount(data.tasksByColumn.length)} kolom
                  </span>
                </div>
                {data.tasksByColumn.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border bg-card/60 p-6 text-center text-xs text-muted-foreground">
                    Belum ada kolom.
                  </p>
                ) : (
                  <div className="rounded-xl border border-border bg-card p-3">
                    <TasksByColumnChart data={data.tasksByColumn} />
                  </div>
                )}
              </div>

              <div className="flex flex-col justify-between gap-4 rounded-[16px] border border-border bg-secondary/35 p-4">
                <div className="flex flex-col items-center gap-3">
                  <h3 className="font-heading text-sm font-semibold">Ringkasan Progres</h3>
                  <ProgressRing
                    percentDone={data.summary.percentDone}
                    done={data.summary.done}
                    total={data.summary.total}
                    size={120}
                  />
                </div>

                {data.tasksByColumn.length > 0 && (
                  <ul className="divide-y divide-border rounded-xl border border-border bg-card px-3">
                    {data.tasksByColumn.map((item) => {
                      const share =
                        data.summary.total > 0
                          ? Math.round((item.count / data.summary.total) * 100)
                          : 0;
                      return (
                        <li
                          key={item.name}
                          className="flex items-center justify-between gap-3 py-2"
                        >
                          <div className="min-w-0 flex-1 space-y-1">
                            <span className="block break-words text-xs font-medium text-foreground">
                              {item.name}
                            </span>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                              <div
                                className="h-full rounded-full bg-[image:var(--brand-gradient)]"
                                style={{ width: `${share}%` }}
                              />
                            </div>
                          </div>
                          <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-foreground">
                            {formatAnalyticsCount(item.count)}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

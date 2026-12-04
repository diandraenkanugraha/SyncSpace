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
    <Card>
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
              <p className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                Belum ada task di workspace ini.
              </p>
            )}

            <div className="space-y-2">
              <h3 className="text-sm font-semibold">Jumlah task per kolom</h3>
              {data.tasksByColumn.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border p-3 text-center text-xs text-muted-foreground">
                  Belum ada kolom.
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {data.tasksByColumn.map((item) => (
                    <li
                      key={item.name}
                      className="flex items-center justify-between gap-3 py-2"
                    >
                      <span className="min-w-0 break-words text-xs">{item.name}</span>
                      <span className="shrink-0 font-mono text-xs font-medium tabular-nums">
                        {formatAnalyticsCount(item.count)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {data.tasksByColumn.length > 0 && (
              <TasksByColumnChart data={data.tasksByColumn} />
            )}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

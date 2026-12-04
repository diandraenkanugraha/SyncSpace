/**
 * Activity log workspace (M5, US-E2).
 * 50 aktivitas terbaru (server sudah urut terbaru di atas), teks Indonesia dari metadata.
 */

'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { HugeiconsIcon } from '@hugeicons/react';
import { Activity01Icon } from '@hugeicons/core-free-icons';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatActivity } from '@/lib/utils/activity';
import { formatRelativeTime } from '@/lib/utils/time';
import type { ActivityLogResponse } from '@/services/ActivityService';

interface ActivityFeedProps {
  workspaceId: string;
}

export function ActivityFeed({ workspaceId }: ActivityFeedProps) {
  const [logs, setLogs] = useState<ActivityLogResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let ignore = false;
    async function loadActivity() {
      try {
        const res = await fetch(`/api/workspaces/${workspaceId}/activity`);
        const json = await res.json();
        if (ignore) return;
        if (!res.ok || !json.ok) {
          setLoadFailed(true);
          toast.error('Gagal memuat aktivitas workspace.');
          return;
        }
        setLogs(json.data);
        setLoadFailed(false);
      } catch {
        if (!ignore) {
          setLoadFailed(true);
          toast.error('Terjadi kesalahan jaringan saat memuat aktivitas.');
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    void loadActivity();
    return () => {
      ignore = true;
    };
  }, [workspaceId, refreshKey]);

  function retryLoad() {
    setLoading(true);
    setLoadFailed(false);
    setRefreshKey((key) => key + 1);
  }

  return (
    <Card className="relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-[image:var(--brand-gradient)]">
      <CardHeader className="space-y-1">
        <CardTitle>
          <h2 className="font-heading flex items-center gap-2 text-lg font-semibold">
            <HugeiconsIcon icon={Activity01Icon} className="size-5 shrink-0" />
            Aktivitas
          </h2>
        </CardTitle>
        <CardDescription className="text-sm">
          {logs.length} aktivitas terbaru di workspace ini, terbaru di atas.
        </CardDescription>
      </CardHeader>

      <CardContent>
        {loading ? (
          <div className="space-y-2">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
          </div>
        ) : loadFailed ? (
          <div className="space-y-3 rounded-lg border border-dashed border-border p-6 text-center">
            <p className="text-sm text-muted-foreground">Aktivitas gagal dimuat.</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={retryLoad}
              className="h-10 motion-safe:transition-colors"
            >
              Coba lagi
            </Button>
          </div>
        ) : logs.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">Belum ada aktivitas.</p>
        ) : (
          <ul className="divide-y divide-border">
            {logs.map((log) => (
              <li
                key={log.id}
                className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3"
              >
                <p className="min-w-0 break-words text-xs text-foreground">
                  <span className="font-medium">{log.actorName}</span>{' '}
                  {formatActivity({ action: log.action, metadata: log.metadata })}
                </p>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {formatRelativeTime(log.createdAt, new Date())}
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

/**
 * Daftar notifikasi (M5, US-E3).
 * Klik baris menandai dibaca; tombol "Tandai semua dibaca" memakai read-all.
 * Notifikasi task_* tidak diberi tautan karena respons tidak memuat boardId.
 */

'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { HugeiconsIcon } from '@hugeicons/react';
import { Notification03Icon, Tick02Icon } from '@hugeicons/core-free-icons';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatRelativeTime } from '@/lib/utils/time';
import { NOTIFICATIONS_CHANGED_EVENT } from '@/lib/utils/notificationEvents';
import { NotificationType } from '@/domain/enums/NotificationType';
import type { NotificationResponseData } from '@/controllers/notificationController';

/** Tautan hanya jika targetnya pasti; task_* tanpa boardId dibiarkan tanpa tautan. */
function notificationHref(notification: NotificationResponseData): string | null {
  if (
    notification.type === NotificationType.MemberAdded &&
    notification.entityType === 'workspace' &&
    notification.entityId
  ) {
    return `/workspaces/${notification.entityId}`;
  }
  return null;
}

export function NotificationsClient() {
  const [notifications, setNotifications] = useState<NotificationResponseData[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let ignore = false;
    async function loadNotifications() {
      try {
        const res = await fetch('/api/notifications');
        const json = await res.json();
        if (ignore) return;
        if (!res.ok || !json.ok) {
          setLoadFailed(true);
          toast.error('Gagal memuat notifikasi.');
          return;
        }
        setNotifications(json.data.notifications);
        setUnreadCount(json.data.unreadCount);
        setLoadFailed(false);
      } catch {
        if (!ignore) {
          setLoadFailed(true);
          toast.error('Terjadi kesalahan jaringan saat memuat notifikasi.');
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    void loadNotifications();
    return () => {
      ignore = true;
    };
  }, [refreshKey]);

  function retryLoad() {
    setLoading(true);
    setLoadFailed(false);
    setRefreshKey((key) => key + 1);
  }

  async function handleMarkRead(notification: NotificationResponseData) {
    if (notification.isRead || markingId) return;

    setMarkingId(notification.id);
    try {
      const res = await fetch(`/api/notifications/${notification.id}/read`, { method: 'PATCH' });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error('Gagal menandai notifikasi dibaca.');
        return;
      }
      setNotifications((prev) =>
        prev.map((item) => (item.id === notification.id ? { ...item, isRead: true } : item)),
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT));
    } catch {
      toast.error('Terjadi kesalahan jaringan saat menandai notifikasi.');
    } finally {
      setMarkingId(null);
    }
  }

  async function handleMarkAllRead() {
    if (unreadCount === 0 || markingAll) return;

    setMarkingAll(true);
    try {
      const res = await fetch('/api/notifications/read-all', { method: 'POST' });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error('Gagal menandai semua notifikasi dibaca.');
        return;
      }
      setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
      window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT));
      toast.success('Semua notifikasi ditandai dibaca.');
    } catch {
      toast.error('Terjadi kesalahan jaringan saat menandai notifikasi.');
    } finally {
      setMarkingAll(false);
    }
  }

  return (
    <main className="min-h-screen px-4 py-8">
      <div className="mx-auto w-full max-w-3xl space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-heading font-semibold tracking-tight">
              <HugeiconsIcon icon={Notification03Icon} className="size-6 text-primary" />
              Notifikasi
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {unreadCount > 0 ? `${unreadCount} notifikasi belum dibaca.` : 'Semua notifikasi sudah dibaca.'}
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={() => void handleMarkAllRead()}
            disabled={unreadCount === 0 || markingAll || loading}
            className="h-10 w-full gap-1.5 sm:w-auto"
          >
            <HugeiconsIcon icon={Tick02Icon} className="size-4" />
            {markingAll ? 'Memproses...' : 'Tandai semua dibaca'}
          </Button>
        </div>

        {loading ? (
          <div className="space-y-2.5">
            <Skeleton className="h-16 w-full rounded-[18px]" />
            <Skeleton className="h-16 w-full rounded-[18px]" />
            <Skeleton className="h-16 w-full rounded-[18px]" />
          </div>
        ) : loadFailed ? (
          <Card className="p-8 text-center">
            <p className="text-sm text-muted-foreground">Notifikasi gagal dimuat.</p>
            <Button
              type="button"
              variant="outline"
              onClick={retryLoad}
              className="mt-4 h-10"
            >
              Coba lagi
            </Button>
          </Card>
        ) : notifications.length === 0 ? (
          <Card className="p-8 text-center">
            <HugeiconsIcon
              icon={Notification03Icon}
              className="mx-auto size-8 text-muted-foreground"
            />
            <p className="mt-3 text-sm font-semibold text-foreground">Belum ada notifikasi</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Notifikasi muncul saat Anda ditugaskan, dikomentari, atau ditambahkan ke workspace.
            </p>
          </Card>
        ) : (
          <ul className="space-y-2">
            {notifications.map((notification) => {
              const href = notificationHref(notification);
              return (
                <li
                  key={notification.id}
                  className={
                    notification.isRead
                      ? 'flex flex-col gap-2 rounded-[18px] border border-border bg-card p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between'
                      : 'flex flex-col gap-2 rounded-[18px] border border-primary/40 bg-accent/60 border-l-4 border-l-primary p-4 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between'
                  }
                >
                  <button
                    type="button"
                    onClick={() => void handleMarkRead(notification)}
                    disabled={notification.isRead || markingId === notification.id}
                    className="min-w-0 flex-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md disabled:cursor-default min-h-10 motion-safe:transition-colors"
                    aria-label={
                      notification.isRead
                        ? notification.message
                        : `${notification.message}. Tandai dibaca.`
                    }
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      {!notification.isRead && (
                        <span
                          className="size-2 rounded-full bg-primary shrink-0 motion-safe:animate-pulse"
                          aria-hidden="true"
                        />
                      )}
                      <p
                        className={
                          notification.isRead
                            ? 'break-words text-sm text-muted-foreground'
                            : 'break-words text-sm font-medium text-foreground'
                        }
                      >
                        {notification.message}
                      </p>
                      {!notification.isRead && (
                        <Badge variant="default" className="text-xs">
                          Baru
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatRelativeTime(notification.createdAt, new Date())}
                    </p>
                  </button>

                  {href && (
                    <Link
                      href={href}
                      className="flex min-h-10 shrink-0 items-center justify-center rounded-md border border-border px-3 text-xs font-medium text-foreground motion-safe:transition-colors hover:bg-muted/50 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      Buka Workspace
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </main>
  );
}

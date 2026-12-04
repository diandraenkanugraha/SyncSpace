/**
 * Donut ring progres persentase task selesai (presentasional).
 * Dipakai bersama oleh DashboardOverview dan WorkspaceAnalyticsPanel.
 */

import { useId } from 'react';
import { formatAnalyticsCount } from '@/lib/utils/analyticsUi';

interface ProgressRingProps {
  percentDone: number;
  done: number;
  total: number;
  size?: number;
}

export function ProgressRing({
  percentDone,
  done,
  total,
  size = 132,
}: ProgressRingProps) {
  const gradientId = useId();
  const percent = Math.min(100, Math.max(0, percentDone));
  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - percent / 100);

  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <div
        className="relative"
        style={{ width: size, height: size }}
        role="img"
        aria-label={`Progres ${percent}% selesai`}
      >
        <svg className="size-full -rotate-90" viewBox="0 0 120 120">
          <defs>
            <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="var(--chart-1)" />
              <stop offset="100%" stopColor="var(--chart-3)" />
            </linearGradient>
          </defs>
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke="var(--border)"
            strokeWidth="10"
            strokeLinecap="round"
          />
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke={`url(#${gradientId})`}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="motion-safe:transition-[stroke-dashoffset] motion-safe:duration-300"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-heading text-2xl font-bold tabular-nums text-foreground">
            {percent}%
          </span>
          <span className="text-xs text-muted-foreground">Selesai</span>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        <span className="font-mono font-semibold tabular-nums text-foreground">
          {formatAnalyticsCount(done)}
        </span>{' '}
        dari{' '}
        <span className="font-mono font-semibold tabular-nums text-foreground">
          {formatAnalyticsCount(total)}
        </span>{' '}
        task selesai
      </p>
    </div>
  );
}

/**
 * Kartu Task Kanban (M3).
 * Menampilkan judul, badge prioritas, assignee, deadline WIB, dan chip label berwarna.
 * Klik kartu membuka dialog detail/edit task.
 */

'use client';

import { useMemo } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Calendar03Icon, UserIcon } from '@hugeicons/core-free-icons';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatDeadline, getDeadlineStatus } from '@/lib/utils/deadline';
import { getPriorityMeta } from '@/lib/utils/kanban';
import type { TaskResponseData } from '@/controllers/boardController';
import type { LabelResponseData } from '@/controllers/labelController';
import { cn } from '@/lib/utils';

interface TaskCardProps {
  task: TaskResponseData;
  labels: readonly LabelResponseData[];
  /** Kolom tempat task berada; task di kolom is_done tidak pernah ditandai. */
  isDone: boolean;
  onClick: () => void;
}

export function TaskCard({ task, labels, isDone, onClick }: TaskCardProps) {
  const priorityMeta = getPriorityMeta(task.priority);

  const taskLabels = useMemo(() => {
    if (!task.labelIds || task.labelIds.length === 0) return [];
    const map = new Map(labels.map((l) => [l.id, l]));
    return task.labelIds.map((id) => map.get(id)).filter((l): l is LabelResponseData => Boolean(l));
  }, [task.labelIds, labels]);

  const deadline = useMemo(() => {
    if (!task.dueDate) return null;
    try {
      const now = new Date();
      return {
        label: formatDeadline(task.dueDate, now),
        status: getDeadlineStatus(task.dueDate, now, isDone),
      };
    } catch {
      return null;
    }
  }, [task.dueDate, isDone]);

  return (
    <Card
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
      className="p-3 cursor-pointer select-none space-y-2.5 transition-all hover:border-primary/50 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {/* Label Chips */}
      {taskLabels.length > 0 && (
        <div className="flex flex-wrap gap-1 items-center">
          {taskLabels.map((l) => {
            const hasColor = Boolean(l.color);
            return (
              <span
                key={l.id}
                className={cn(
                  'inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium border leading-none text-foreground',
                  !hasColor && 'bg-muted border-border',
                )}
                style={
                  hasColor
                    ? {
                        backgroundColor: `${l.color}20`,
                        borderColor: `${l.color}60`,
                      }
                    : undefined
                }
              >
                {hasColor && (
                  <span
                    className="size-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: l.color! }}
                  />
                )}
                {l.name}
              </span>
            );
          })}
        </div>
      )}

      {/* Judul Task */}
      <h4 className="text-xs font-semibold leading-snug line-clamp-2 text-foreground">
        {task.title}
      </h4>

      {/* Footer Info: Priority, Deadline, Assignee */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 text-[11px] text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <Badge
            variant={priorityMeta.variant}
            className={cn('text-[10px] h-4 px-1.5 font-normal', priorityMeta.className)}
          >
            {priorityMeta.label}
          </Badge>

          {deadline && (
            <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
              <HugeiconsIcon icon={Calendar03Icon} className="size-3 shrink-0" />
              <span>{deadline.label}</span>
            </span>
          )}

                    {deadline && deadline.status !== 'none' && (
            <Badge
              variant="outline"
              className={cn(
                'text-[10px] h-4 px-1.5 font-medium',
                deadline.status === 'overdue' &&
                  'border-red-600/50 bg-red-600/10 text-red-800 dark:border-red-500/50 dark:bg-red-500/15 dark:text-red-400',
                deadline.status === 'soon' &&
                  'border-amber-600/50 bg-amber-500/15 text-amber-800 dark:border-amber-500/50 dark:text-amber-400',
              )}
            >
              {deadline.status === 'overdue' ? 'Terlambat' : 'Segera'}
            </Badge>
          )}
        </div>

        {task.assignee && (
          <span
            className="flex items-center gap-1 max-w-[100px] truncate text-[10px] text-muted-foreground font-medium"
            title={task.assignee.displayName}
          >
            <HugeiconsIcon icon={UserIcon} className="size-3 shrink-0" />
            <span className="truncate">{task.assignee.displayName}</span>
          </span>
        )}
      </div>
    </Card>
  );
}

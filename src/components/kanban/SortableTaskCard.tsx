/**
 * Wrapper TaskCard yang bisa di-drag (dnd-kit).
 * Menggunakan useSortable + DragOverlay, opacity kurangi saat drag,
 * target sentuh >= 40px, klik tetap buka dialog.
 */

'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { TaskCard } from '@/components/kanban/TaskCard';
import type { TaskResponseData } from '@/controllers/boardController';
import type { LabelResponseData } from '@/controllers/labelController';

interface SortableTaskCardProps {
  task: TaskResponseData;
  labels: readonly LabelResponseData[];
  isDone: boolean;
  dragDisabled?: boolean;
  onClick: () => void;
  'data-dnd-kit-sortable-id': string;
}

export function SortableTaskCard({
  task,
  labels,
  isDone,
  dragDisabled = false,
  onClick,
  'data-dnd-kit-sortable-id': sortableId,
}: SortableTaskCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: sortableId, disabled: dragDisabled });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    // Target sentuh minimal 40px (Card sudah memiliki padding, tapi pastikan)
    minHeight: '40px',
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      // Pastikan klik pada card tetap jalan (listeners dari useSortable tidak mencegah click)
    >
      <TaskCard task={task} labels={labels} isDone={isDone} onClick={onClick} />
    </div>
  );
}
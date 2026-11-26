/**
 * Wrapper TaskCard yang bisa di-drag (dnd-kit).
 * Menggunakan useSortable + DragOverlay, opacity kurangi saat drag,
 * target sentuh >= 40px, klik tetap buka dialog.
 */

'use client';

import { useRef } from 'react';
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
  const cardRef = useRef<HTMLDivElement>(null);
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

  // Gabungkan ref dari useSortable dengan ref lokal untuk DragOverlay
  const combinedRef = (node: HTMLDivElement | null) => {
    setNodeRef(node);
    cardRef.current = node;
  };

  return (
    <div
      ref={combinedRef}
      style={style}
      {...attributes}
      {...listeners}
      // Pastikan klik pada card tetap jalan (listeners dari useSortable tidak mencegah click)
    >
      <TaskCard task={task} labels={labels} isDone={isDone} onClick={onClick} />
    </div>
  );
}
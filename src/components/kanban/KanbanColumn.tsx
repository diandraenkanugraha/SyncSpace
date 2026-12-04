/**
 * Komponen Kolom Kanban (M3 + M4 drag-and-drop).
 * Menampilkan nama kolom, badge isDone, jumlah task, daftar kartu task,
 * dan aksi manajemen kolom (ubah nama, status isDone, hapus) jika diizinkan policy.
 * M4: useDroppable untuk kolom kosong, SortableContext + verticalListSortingStrategy.
 */

'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Add01Icon,
  Edit02Icon,
  Delete02Icon,
  Tick02Icon,
} from '@hugeicons/core-free-icons';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useDroppable } from '@dnd-kit/core';
import { SortableTaskCard } from '@/components/kanban/SortableTaskCard';
import type { ColumnResponseData, TaskResponseData } from '@/controllers/boardController';
import type { LabelResponseData } from '@/controllers/labelController';
import { cn } from '@/lib/utils';

interface KanbanColumnProps {
  column: ColumnResponseData;
  tasks: readonly TaskResponseData[];
  labels: readonly LabelResponseData[];
  canManageBoard: boolean;
  dragDisabled?: boolean;
  onAddTask: (columnId: string) => void;
  onSelectTask: (task: TaskResponseData) => void;
  onRefresh: () => void;
}

export function KanbanColumn({
  column,
  tasks,
  labels,
  canManageBoard,
  dragDisabled = false,
  onAddTask,
  onSelectTask,
  onRefresh,
}: KanbanColumnProps) {
  // Edit column state
  const [editOpen, setEditOpen] = useState(false);
  const [colName, setColName] = useState(column.name);
  const [isDone, setIsDone] = useState(column.isDone);
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete column state
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Droppable untuk area task (kolom bisa menerima drop)
  const { setNodeRef: setDroppableRef, isOver } = useDroppable({ id: column.id });

  async function handleUpdateColumn(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = colName.trim();
    if (!trimmed) {
      toast.error('Nama kolom wajib diisi.');
      return;
    }
    if (trimmed.length > 40) {
      toast.error('Nama kolom maksimal 40 karakter.');
      return;
    }

    setSavingEdit(true);
    try {
      const res = await fetch(`/api/columns/${column.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmed,
          isDone,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json.error?.message ?? 'Gagal memperbarui kolom.');
        return;
      }
      toast.success('Kolom berhasil diperbarui!');
      setEditOpen(false);
      onRefresh();
    } catch {
      toast.error('Terjadi kesalahan jaringan.');
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDeleteColumn() {
    setDeleting(true);
    try {
      const res = await fetch(`/api/columns/${column.id}`, {
        method: 'DELETE',
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        // Tampilkan pesan error server bila ditolak (misal CONFLICT: masih ada task atau tinggal 1 kolom)
        toast.error(json.error?.message ?? 'Gagal menghapus kolom.');
        return;
      }
      toast.success('Kolom berhasil dihapus.');
      setDeleteOpen(false);
      onRefresh();
    } catch {
      toast.error('Terjadi kesalahan jaringan.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div
      className={cn(
        'flex flex-col min-w-72 w-72 sm:w-80 shrink-0 rounded-xl border border-border bg-card/60 p-3 shadow-xs max-h-[calc(100vh-12rem)] motion-safe:transition-colors',
        isOver && 'border-primary/50 bg-primary/5', // highlight saat disorot
      )}
      ref={setDroppableRef}
    >
      {/* Header Kolom */}
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-border/60">
        <div className="flex items-center gap-2 min-w-0">
          <h3 className="font-heading font-semibold text-sm truncate text-foreground" title={column.name}>
            {column.name}
          </h3>
          <Badge variant="secondary" className="h-6 px-2 text-xs font-mono tabular-nums shrink-0 font-normal">
            {tasks.length}
          </Badge>
          {column.isDone && (
            <Badge variant="outline" className="h-6 px-2 text-xs gap-1 shrink-0 text-emerald-700 dark:text-emerald-400 border-emerald-500/30">
              <HugeiconsIcon icon={Tick02Icon} className="size-3" />
              Done
            </Badge>
          )}
        </div>

        {canManageBoard && (
          <div className="flex items-center gap-1 shrink-0">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                setColName(column.name);
                setIsDone(column.isDone);
                setEditOpen(true);
              }}
              aria-label="Ubah kolom"
              title="Ubah Kolom"
            >
              <HugeiconsIcon icon={Edit02Icon} className="size-4 text-muted-foreground" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setDeleteOpen(true)}
              className="text-destructive hover:text-destructive"
              aria-label="Hapus kolom"
              title="Hapus Kolom"
            >
              <HugeiconsIcon icon={Delete02Icon} className="size-4" />
            </Button>
          </div>
        )}
      </div>

      {/* Daftar Task (Vertical Scroll) - SortableContext untuk dnd-kit */}
      <SortableContext
        items={tasks.map((t) => t.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="flex-1 overflow-y-auto py-2.5 space-y-2 pr-1 min-h-[40px]">
          {tasks.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border/80 bg-muted/20 p-4 text-center min-h-[72px] flex items-center justify-center">
              <p className="text-xs text-muted-foreground">Belum ada task. Taruh task di sini.</p>
            </div>
          ) : (
            tasks.map((task) => (
              <SortableTaskCard
                key={task.id}
                task={task}
                labels={labels}
                isDone={column.isDone}
                dragDisabled={dragDisabled}
                onClick={() => onSelectTask(task)}
                data-dnd-kit-sortable-id={task.id}
              />
            ))
          )}
        </div>
      </SortableContext>

      {/* Tombol Tambah Task */}
      <div className="pt-2 border-t border-border/60">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onAddTask(column.id)}
          className="h-10 w-full justify-start text-xs text-muted-foreground hover:text-foreground gap-1.5"
        >
          <HugeiconsIcon icon={Add01Icon} className="size-4" />
          Tambah Task
        </Button>
      </div>

      {/* Dialog Ubah Kolom */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto">
          <form onSubmit={handleUpdateColumn}>
            <DialogHeader>
              <DialogTitle>Ubah Kolom</DialogTitle>
              <DialogDescription className="text-sm">Perbarui nama kolom atau tandai sebagai kolom selesai.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor={`col-name-${column.id}`}>
                  Nama Kolom <span className="text-destructive">*</span>
                </Label>
                <Input
                  id={`col-name-${column.id}`}
                  value={colName}
                  onChange={(e) => setColName(e.target.value)}
                  maxLength={40}
                  disabled={savingEdit}
                  required
                  autoFocus
                />
                <p className="text-xs text-muted-foreground">1-40 karakter.</p>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id={`col-done-${column.id}`}
                  checked={isDone}
                  onChange={(e) => setIsDone(e.target.checked)}
                  disabled={savingEdit}
                  className="rounded border-input text-primary focus:ring-ring size-4"
                />
                <Label htmlFor={`col-done-${column.id}`} className="cursor-pointer text-xs">
                  Tandai sebagai kolom selesai (is_done)
                </Label>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditOpen(false)} disabled={savingEdit}>
                Batal
              </Button>
              <Button type="submit" disabled={savingEdit}>
                {savingEdit ? 'Menyimpan...' : 'Simpan Perubahan'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Konfirmasi Hapus Kolom */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="sm:max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-destructive">Hapus Kolom?</DialogTitle>
            <DialogDescription className="text-sm">
              Apakah Anda yakin ingin menghapus kolom &ldquo;{column.name}&rdquo;? Kolom tidak dapat dihapus jika masih terdapat task di dalamnya atau jika tersisa satu kolom saja.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4">
            <Button type="button" variant="outline" onClick={() => setDeleteOpen(false)} disabled={deleting}>
              Batal
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleDeleteColumn}
              disabled={deleting}
            >
              {deleting ? 'Menghapus...' : 'Ya, Hapus Kolom'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
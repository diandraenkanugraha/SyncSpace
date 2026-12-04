/**
 * Dialog Task Kanban (M3): Buat, Ubah, dan Hapus Task.
 * Memuat form judul, deskripsi, prioritas, deadline WIB, assignee, kolom/status, dan label.
 * Menggunakan inner form dengan key untuk inisialisasi state tanpa setState di effect.
 */

'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { HugeiconsIcon } from '@hugeicons/react';
import { Delete02Icon, Calendar03Icon } from '@hugeicons/core-free-icons';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Priority, PRIORITY_VALUES } from '@/domain/enums/Priority';
import { toWibIso, splitWib } from '@/lib/utils/deadline';
import { formatPriority } from '@/lib/utils/kanban';
import { PolicyFactory } from '@/domain/factories/PolicyFactory';
import { MemberRole } from '@/domain/enums/MemberRole';
import { CommentSection } from '@/components/collaboration/CommentSection';
import type { TaskResponseData, ColumnResponseData } from '@/controllers/boardController';
import type { LabelResponseData } from '@/controllers/labelController';
import type { MemberResponseData } from '@/controllers/workspaceController';
import { cn } from '@/lib/utils';

interface TaskDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task: TaskResponseData | null;
  defaultColumnId?: string;
  columns: readonly ColumnResponseData[];
  labels: readonly LabelResponseData[];
  members: readonly MemberResponseData[];
  myRole: string;
  currentUserId: string;
  onSuccess: () => void;
}

interface TaskFormProps {
  task: TaskResponseData | null;
  defaultColumnId?: string;
  columns: readonly ColumnResponseData[];
  labels: readonly LabelResponseData[];
  members: readonly MemberResponseData[];
  myRole: string;
  currentUserId: string;
  onClose: () => void;
  onSuccess: () => void;
}

function TaskForm({
  task,
  defaultColumnId,
  columns,
  labels,
  members,
  myRole,
  currentUserId,
  onClose,
  onSuccess,
}: TaskFormProps) {
  const isEditing = Boolean(task);

  // Inisialisasi deadline dari task
  const initialDeadline = task?.dueDate ? (() => {
    try {
      const split = splitWib(task.dueDate);
      return { has: true, date: split.date, time: split.time };
    } catch {
      return { has: false, date: '', time: '23:59' };
    }
  })() : { has: false, date: '', time: '23:59' };

  const [columnId, setColumnId] = useState<string>(
    task?.columnId ?? defaultColumnId ?? (columns[0]?.id || '')
  );
  const [title, setTitle] = useState(task?.title ?? '');
  const [description, setDescription] = useState(task?.description ?? '');
  const [priority, setPriority] = useState<string>(task?.priority ?? Priority.Medium);
  const [hasDeadline, setHasDeadline] = useState(initialDeadline.has);
  const [dueDateDate, setDueDateDate] = useState(initialDeadline.date);
  const [dueDateTime, setDueDateTime] = useState(initialDeadline.time);
  const [assigneeId, setAssigneeId] = useState<string>(task?.assigneeId ?? 'unassigned');
  const [selectedLabelIds, setSelectedLabelIds] = useState<string[]>(task?.labelIds ?? []);

  const [saving, setSaving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Evaluasi policy
  const roleEnum = (myRole as MemberRole) || MemberRole.Member;
  const policy = PolicyFactory.forRole(roleEnum);
  const canDelete = isEditing && task
    ? policy.canDeleteTask(task.createdBy === currentUserId)
    : false;

  function toggleLabel(labelId: string) {
    setSelectedLabelIds((prev) =>
      prev.includes(labelId) ? prev.filter((id) => id !== labelId) : [...prev, labelId],
    );
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      toast.error('Judul task wajib diisi.');
      return;
    }
    if (trimmedTitle.length > 120) {
      toast.error('Judul task maksimal 120 karakter.');
      return;
    }
    if (description.trim().length > 2000) {
      toast.error('Deskripsi task maksimal 2000 karakter.');
      return;
    }

    let dueDateIso: string | null = null;
    if (hasDeadline && dueDateDate) {
      try {
        dueDateIso = toWibIso(dueDateDate, dueDateTime || '23:59');
      } catch (err) {
        toast.error((err as Error).message ?? 'Deadline tidak valid.');
        return;
      }
    }

    const payload = {
      title: trimmedTitle,
      description: description.trim() || null,
      priority,
      dueDate: dueDateIso,
      assigneeId: assigneeId === 'unassigned' ? null : assigneeId,
      columnId,
    };

    setSaving(true);
    try {
      let savedTaskId: string;

      if (isEditing && task) {
        const res = await fetch(`/api/tasks/${task.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (!res.ok || !json.ok) {
          toast.error(json.error?.message ?? 'Gagal memperbarui task.');
          return;
        }
        savedTaskId = task.id;
      } else {
        const res = await fetch('/api/tasks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (!res.ok || !json.ok) {
          toast.error(json.error?.message ?? 'Gagal membuat task.');
          return;
        }
        savedTaskId = json.data.id;
      }

      // Simpan label lewat PUT /api/tasks/:id/labels
      const labelRes = await fetch(`/api/tasks/${savedTaskId}/labels`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ labelIds: selectedLabelIds }),
      });
      const labelJson = await labelRes.json();
      if (!labelRes.ok || !labelJson.ok) {
        toast.error(labelJson.error?.message ?? 'Task disimpan, tetapi gagal menyimpan label.');
      } else {
        toast.success(isEditing ? 'Task berhasil diperbarui!' : 'Task berhasil dibuat!');
      }

      onClose();
      onSuccess();
    } catch {
      toast.error('Terjadi kesalahan jaringan.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!task) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: 'DELETE',
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json.error?.message ?? 'Gagal menghapus task.');
        return;
      }
      toast.success('Task berhasil dihapus.');
      setDeleteOpen(false);
      onClose();
      onSuccess();
    } catch {
      toast.error('Terjadi kesalahan jaringan.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <form onSubmit={handleSave} className="space-y-4">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Detail Task' : 'Buat Task Baru'}</DialogTitle>
          <DialogDescription className="text-sm">
            {isEditing
              ? 'Perbarui informasi kartu task di bawah ini.'
              : 'Tambahkan task baru ke kolom board Kanban.'}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-2">
          {/* Judul Task */}
          <div className="grid gap-1.5">
            <Label htmlFor="task-title" className="text-sm">
              Judul <span className="text-destructive">*</span>
            </Label>
            <Input
              id="task-title"
              placeholder="Contoh: Rancang arsitektur database"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
              disabled={saving}
              required
              autoFocus
              className="rounded-full pl-4"
            />
          </div>

          {/* Status / Kolom */}
          <div className="grid gap-1.5">
            <Label htmlFor="task-column" className="text-sm">Status / Kolom</Label>
            <Select value={columnId} onValueChange={setColumnId} disabled={saving}>
              <SelectTrigger id="task-column" className="h-10 w-full rounded-full bg-secondary px-3">
                <SelectValue placeholder="Pilih kolom" />
              </SelectTrigger>
              <SelectContent>
                {columns.map((col) => (
                  <SelectItem key={col.id} value={col.id}>
                    {col.name} {col.isDone && '(Done)'}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Prioritas & Assignee */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="task-priority" className="text-sm">Prioritas</Label>
              <Select value={priority} onValueChange={setPriority} disabled={saving}>
                <SelectTrigger id="task-priority" className="h-10 w-full rounded-full bg-secondary px-3">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PRIORITY_VALUES.map((p) => (
                    <SelectItem key={p} value={p}>
                      {formatPriority(p)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="task-assignee" className="text-sm">Assignee</Label>
              <Select value={assigneeId} onValueChange={setAssigneeId} disabled={saving}>
                <SelectTrigger id="task-assignee" className="h-10 w-full rounded-full bg-secondary px-3">
                  <SelectValue placeholder="Pilih anggota" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="unassigned">Tanpa Assignee</SelectItem>
                  {members.map((m) => (
                    <SelectItem key={m.userId} value={m.userId}>
                      {m.displayName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Deadline WIB (Date & Time) */}
          <div className="grid gap-2.5 rounded-lg border border-border p-3 bg-card/30">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label htmlFor="deadline-toggle" className="flex items-center gap-1.5 cursor-pointer text-sm font-medium">
                <HugeiconsIcon icon={Calendar03Icon} className="size-4 text-muted-foreground" />
                Batas Waktu (Deadline WIB)
              </Label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-10"
                onClick={() => {
                  if (hasDeadline) {
                    setHasDeadline(false);
                    setDueDateDate('');
                  } else {
                    setHasDeadline(true);
                  }
                }}
              >
                {hasDeadline ? 'Hapus Deadline' : 'Pasang Deadline'}
              </Button>
            </div>

            {hasDeadline && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                <div>
                  <Input
                    type="date"
                    value={dueDateDate}
                    onChange={(e) => setDueDateDate(e.target.value)}
                    disabled={saving}
                    required={hasDeadline}
                    className="h-10 text-sm rounded-full pl-4"
                  />
                </div>
                <div>
                  <Input
                    type="time"
                    value={dueDateTime}
                    onChange={(e) => setDueDateTime(e.target.value)}
                    disabled={saving}
                    className="h-10 text-sm rounded-full pl-4"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Label Selector */}
          {labels.length > 0 && (
            <div className="grid gap-1.5">
              <Label className="text-sm">Label</Label>
              <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto p-2 rounded-lg border border-border bg-card/30">
                {labels.map((l) => {
                  const isSelected = selectedLabelIds.includes(l.id);
                  return (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => toggleLabel(l.id)}
                      className={cn(
                        'min-h-10 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs motion-safe:transition-colors border select-none text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        isSelected
                          ? 'ring-1 ring-primary font-medium'
                          : 'opacity-75 hover:opacity-100',
                      )}
                      style={{
                        backgroundColor: l.color ? `${l.color}25` : undefined,
                        borderColor: l.color ? `${l.color}80` : undefined,
                      }}
                    >
                      <span
                        className="size-2 rounded-full shrink-0"
                        style={{ backgroundColor: l.color || '#888' }}
                      />
                      {l.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Deskripsi */}
          <div className="grid gap-1.5">
            <Label htmlFor="task-desc" className="text-sm">Deskripsi (Opsional)</Label>
            <Textarea
              id="task-desc"
              placeholder="Detail penjelasan atau instruksi task..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={2000}
              rows={3}
              disabled={saving}
            />
            <p className="text-xs text-muted-foreground">Maksimal 2000 karakter.</p>
          </div>
        </div>

        <DialogFooter className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-4 border-t border-border">
          <div>
            {canDelete && (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => setDeleteOpen(true)}
                disabled={saving}
                className="h-10 gap-1.5 w-full sm:w-auto"
              >
                <HugeiconsIcon icon={Delete02Icon} className="size-4" />
                Hapus Task
              </Button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={saving}
              className="h-10"
            >
              Batal
            </Button>
            <Button type="submit" disabled={saving} className="h-10">
              {saving ? 'Menyimpan...' : isEditing ? 'Simpan' : 'Buat Task'}
            </Button>
          </div>
        </DialogFooter>
      </form>

      {/* Komentar (US-E1): di luar <form> task agar tidak ada form bersarang */}
      {isEditing && task && (
        <div className="mt-6 pt-2">
          <CommentSection
            key={task.id}
            taskId={task.id}
            myRole={myRole}
            currentUserId={currentUserId}
          />
        </div>
      )}

      {/* Dialog Konfirmasi Hapus Task */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-destructive">Hapus Task?</DialogTitle>
            <DialogDescription className="text-sm">
              Task &ldquo;{task?.title}&rdquo; akan dihapus secara permanen. Tindakan ini tidak dapat dibatalkan.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteOpen(false)}
              disabled={deleting}
              className="h-10"
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleDelete}
              disabled={deleting}
              className="h-10"
            >
              {deleting ? 'Menghapus...' : 'Ya, Hapus Task'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function TaskDialog({
  open,
  onOpenChange,
  task,
  defaultColumnId,
  columns,
  labels,
  members,
  myRole,
  currentUserId,
  onSuccess,
}: TaskDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        {open && (
          <TaskForm
            key={task ? task.id : `new-${defaultColumnId ?? ''}`}
            task={task}
            defaultColumnId={defaultColumnId}
            columns={columns}
            labels={labels}
            members={members}
            myRole={myRole}
            currentUserId={currentUserId}
            onClose={() => onOpenChange(false)}
            onSuccess={onSuccess}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

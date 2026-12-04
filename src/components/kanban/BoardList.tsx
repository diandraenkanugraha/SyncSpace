/**
 * Komponen Daftar Board di Halaman Workspace (M3, US-D1).
 * Menampilkan daftar board, tombol buat board baru, ubah, dan hapus board (hanya canManageBoard).
 * Juga menyediakan tombol buka dialog kelola label workspace (canManageLabels).
 */

'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Add01Icon,
  KanbanIcon,
  Edit02Icon,
  Delete02Icon,
  Tag01Icon,
} from '@hugeicons/core-free-icons';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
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
import { Textarea } from '@/components/ui/textarea';
import { LabelManager } from '@/components/kanban/LabelManager';
import type { BoardResponseData } from '@/controllers/boardController';
import type { LabelResponseData } from '@/controllers/labelController';

interface BoardListProps {
  workspaceId: string;
  canManageBoard: boolean;
  canManageLabels: boolean;
}

export function BoardList({
  workspaceId,
  canManageBoard,
  canManageLabels,
}: BoardListProps) {
  const [boards, setBoards] = useState<BoardResponseData[]>([]);
  const [labels, setLabels] = useState<LabelResponseData[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  // Create board state
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);

  // Edit board state
  const [editingBoard, setEditingBoard] = useState<BoardResponseData | null>(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete board state
  const [deleteTarget, setDeleteTarget] = useState<BoardResponseData | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Labels dialog state
  const [labelManagerOpen, setLabelManagerOpen] = useState(false);

  useEffect(() => {
    let ignore = false;
    async function loadData() {
      try {
        const [boardRes, labelRes] = await Promise.all([
          fetch(`/api/workspaces/${workspaceId}/boards`),
          fetch(`/api/workspaces/${workspaceId}/labels`),
        ]);

        const [boardJson, labelJson] = await Promise.all([
          boardRes.json(),
          labelRes.json(),
        ]);

        if (ignore) return;

        if (boardRes.ok && boardJson.ok) {
          setBoards(boardJson.data);
        }
        if (labelRes.ok && labelJson.ok) {
          setLabels(labelJson.data);
        }
      } catch {
        if (!ignore) toast.error('Gagal memuat data board.');
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    loadData();
    return () => {
      ignore = true;
    };
  }, [workspaceId, refreshKey]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      toast.error('Nama board wajib diisi.');
      return;
    }
    if (trimmed.length > 60) {
      toast.error('Nama board maksimal 60 karakter.');
      return;
    }
    if (description.trim().length > 500) {
      toast.error('Deskripsi board maksimal 500 karakter.');
      return;
    }

    setCreating(true);
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/boards`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmed,
          description: description.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json.error?.message ?? 'Gagal membuat board.');
        return;
      }
      toast.success('Board berhasil dibuat!');
      setName('');
      setDescription('');
      setCreateOpen(false);
      setRefreshKey((k) => k + 1);
    } catch {
      toast.error('Terjadi kesalahan jaringan.');
    } finally {
      setCreating(false);
    }
  }

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!editingBoard) return;
    const trimmed = editName.trim();
    if (!trimmed) {
      toast.error('Nama board wajib diisi.');
      return;
    }
    if (trimmed.length > 60) {
      toast.error('Nama board maksimal 60 karakter.');
      return;
    }
    if (editDescription.trim().length > 500) {
      toast.error('Deskripsi board maksimal 500 karakter.');
      return;
    }

    setSavingEdit(true);
    try {
      const res = await fetch(`/api/boards/${editingBoard.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmed,
          description: editDescription.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json.error?.message ?? 'Gagal memperbarui board.');
        return;
      }
      toast.success('Board berhasil diperbarui!');
      setEditingBoard(null);
      setRefreshKey((k) => k + 1);
    } catch {
      toast.error('Terjadi kesalahan jaringan.');
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/boards/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json.error?.message ?? 'Gagal menghapus board.');
        return;
      }
      toast.success('Board berhasil dihapus.');
      setDeleteTarget(null);
      setRefreshKey((k) => k + 1);
    } catch {
      toast.error('Terjadi kesalahan jaringan.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <CardTitle>
            <h2 className="font-heading text-lg font-semibold flex items-center gap-2">
              <HugeiconsIcon icon={KanbanIcon} className="size-5 shrink-0" />
              Board Kanban ({boards.length})
            </h2>
          </CardTitle>
          <CardDescription className="text-sm">
            Kelola alur kerja dan task menggunakan papan Kanban.
          </CardDescription>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canManageLabels && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setLabelManagerOpen(true)}
              className="h-10 gap-1.5 motion-safe:transition-colors"
            >
              <HugeiconsIcon icon={Tag01Icon} className="size-4" />
              Kelola Label
            </Button>
          )}

          {canManageBoard && (
            <Button
              size="sm"
              onClick={() => setCreateOpen(true)}
              className="h-10 gap-1.5 motion-safe:transition-colors"
            >
              <HugeiconsIcon icon={Add01Icon} className="size-4" />
              Buat Board
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent>
        {loading ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <Skeleton className="h-28 w-full rounded-lg" />
            <Skeleton className="h-28 w-full rounded-lg" />
          </div>
        ) : boards.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border p-6 text-center">
            <HugeiconsIcon icon={KanbanIcon} className="size-8 text-muted-foreground" />
            <h3 className="text-sm font-semibold">Belum ada board</h3>
            <p className="text-xs text-muted-foreground max-w-sm">
              Buat board pertama untuk mulai menyusun kolom dan task di workspace ini.
            </p>
            {canManageBoard && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCreateOpen(true)}
                className="mt-2 h-10 gap-1.5 text-xs motion-safe:transition-colors"
              >
                <HugeiconsIcon icon={Add01Icon} className="size-4" />
                Buat Board Pertama
              </Button>
            )}
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {boards.map((b) => (
              <div
                key={b.id}
                className="group relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-[image:var(--brand-gradient)] flex flex-col justify-between p-4 rounded-[18px] border border-border bg-card shadow-xs hover:border-primary motion-safe:transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/boards/${b.id}`}
                      className="inline-flex min-h-10 items-center font-semibold text-sm hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm motion-safe:transition-colors line-clamp-1"
                    >
                      {b.name}
                    </Link>

                    {canManageBoard && (
                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setEditingBoard(b);
                            setEditName(b.name);
                            setEditDescription(b.description ?? '');
                          }}
                          title="Ubah Board"
                          aria-label="Ubah Board"
                          className="motion-safe:transition-colors"
                        >
                          <HugeiconsIcon icon={Edit02Icon} className="size-4 text-muted-foreground" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeleteTarget(b)}
                          className="text-destructive hover:text-destructive hover:bg-destructive/10 motion-safe:transition-colors"
                          title="Hapus Board"
                          aria-label="Hapus Board"
                        >
                          <HugeiconsIcon icon={Delete02Icon} className="size-4" />
                        </Button>
                      </div>
                    )}
                  </div>

                  <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
                    {b.description || 'Tidak ada deskripsi.'}
                  </p>
                </div>

                <div className="pt-2 flex items-center justify-between">
                  <Link
                    href={`/boards/${b.id}`}
                    className="inline-flex min-h-10 items-center text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm motion-safe:transition-colors"
                  >
                    Buka Board &rarr;
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>

      {/* Dialog Buat Board */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleCreate}>
            <DialogHeader>
              <DialogTitle>Buat Board Baru</DialogTitle>
              <DialogDescription>
                Papan Kanban baru otomatis dilengkapi kolom To Do, In Progress, dan Done.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="new-board-name">
                  Nama Board <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="new-board-name"
                  placeholder="Contoh: Sprint 1"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={60}
                  disabled={creating}
                  required
                  autoFocus
                />
                <p className="text-xs text-muted-foreground">1-60 karakter.</p>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="new-board-desc">Deskripsi (Opsional)</Label>
                <Textarea
                  id="new-board-desc"
                  placeholder="Deskripsi tujuan board..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={500}
                  rows={3}
                  disabled={creating}
                />
                <p className="text-xs text-muted-foreground">Maksimal 500 karakter.</p>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)} disabled={creating}>
                Batal
              </Button>
              <Button type="submit" disabled={creating}>
                {creating ? 'Membuat...' : 'Buat Board'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Ubah Board */}
      <Dialog open={Boolean(editingBoard)} onOpenChange={(o) => !o && setEditingBoard(null)}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleUpdate}>
            <DialogHeader>
              <DialogTitle>Ubah Board</DialogTitle>
              <DialogDescription>Perbarui nama dan deskripsi board.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="edit-board-name">Nama Board</Label>
                <Input
                  id="edit-board-name"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  maxLength={60}
                  disabled={savingEdit}
                  required
                  autoFocus
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="edit-board-desc">Deskripsi</Label>
                <Textarea
                  id="edit-board-desc"
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  maxLength={500}
                  rows={3}
                  disabled={savingEdit}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditingBoard(null)} disabled={savingEdit}>
                Batal
              </Button>
              <Button type="submit" disabled={savingEdit}>
                {savingEdit ? 'Menyimpan...' : 'Simpan Perubahan'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Konfirmasi Hapus Board */}
      <Dialog open={Boolean(deleteTarget)} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-destructive">Hapus Board?</DialogTitle>
            <DialogDescription>
              Apakah Anda yakin ingin menghapus board &ldquo;{deleteTarget?.name}&rdquo;? Seluruh kolom dan task di dalamnya akan terhapus secara permanen.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4">
            <Button type="button" variant="outline" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Batal
            </Button>
            <Button type="button" variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting ? 'Menghapus...' : 'Ya, Hapus Board'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Kelola Label Workspace */}
      <LabelManager
        open={labelManagerOpen}
        onOpenChange={setLabelManagerOpen}
        workspaceId={workspaceId}
        labels={labels}
        onLabelsChanged={() => setRefreshKey((k) => k + 1)}
      />
    </Card>
  );
}

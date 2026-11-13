/**
 * Komponen Klien Papan Kanban /boards/[id] (M3).
 * Menampilkan kolom horizontal berurutan posisi, kartu task, dialog task,
 * dialog tambah kolom, dan dialog kelola label.
 * View memanggil Route Handlers via fetch (tanpa Supabase langsung).
 * Hak akses dievaluasi melalui PolicyFactory.forRole(myRole).
 */

'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  ArrowLeft02Icon,
  Add01Icon,
  Tag01Icon,
  KanbanIcon,
} from '@hugeicons/core-free-icons';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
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
import { KanbanColumn } from '@/components/kanban/KanbanColumn';
import { TaskDialog } from '@/components/kanban/TaskDialog';
import { LabelManager } from '@/components/kanban/LabelManager';
import { sortByPosition } from '@/lib/utils/kanban';
import { PolicyFactory } from '@/domain/factories/PolicyFactory';
import { MemberRole } from '@/domain/enums/MemberRole';
import type {
  BoardResponseData,
  ColumnResponseData,
  TaskResponseData,
} from '@/controllers/boardController';
import type { LabelResponseData } from '@/controllers/labelController';
import type { MemberResponseData } from '@/controllers/workspaceController';

interface BoardDetailResponse {
  board: BoardResponseData;
  workspaceId: string;
  myRole: string;
  columns: ColumnResponseData[];
  labels: LabelResponseData[];
}

interface BoardClientProps {
  boardId: string;
  currentUserId: string;
}

export function BoardClient({ boardId, currentUserId }: BoardClientProps) {
  const [boardData, setBoardData] = useState<BoardDetailResponse | null>(null);
  const [members, setMembers] = useState<MemberResponseData[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  // Task Dialog state
  const [taskDialogOpen, setTaskDialogOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskResponseData | null>(null);
  const [targetColumnId, setTargetColumnId] = useState<string>('');

  // Add Column Dialog state
  const [addColumnOpen, setAddColumnOpen] = useState(false);
  const [newColName, setNewColName] = useState('');
  const [newColIsDone, setNewColIsDone] = useState(false);
  const [creatingColumn, setCreatingColumn] = useState(false);

  // Label Manager Dialog state
  const [labelManagerOpen, setLabelManagerOpen] = useState(false);

  useEffect(() => {
    let ignore = false;
    async function loadBoard() {
      try {
        const res = await fetch(`/api/boards/${boardId}`);
        const json = await res.json();
        if (ignore) return;
        if (!res.ok || !json.ok) {
          if (res.status === 404 || json.error?.code === 'NOT_FOUND') {
            setNotFound(true);
          } else {
            toast.error(json.error?.message ?? 'Gagal memuat papan board.');
          }
          return;
        }

        setBoardData(json.data);

        // Muat daftar anggota workspace untuk pilihan assignee
        if (json.data.workspaceId) {
          try {
            const membersRes = await fetch(`/api/workspaces/${json.data.workspaceId}/members`);
            const membersJson = await membersRes.json();
            if (!ignore && membersRes.ok && membersJson.ok) {
              setMembers(membersJson.data);
            }
          } catch {
            // Gagal muat anggota tidak memblokir render board
          }
        }
      } catch {
        if (!ignore) toast.error('Terjadi kesalahan jaringan.');
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    loadBoard();
    return () => {
      ignore = true;
    };
  }, [boardId, refreshKey]);

  // Evaluasi policy
  const roleEnum = (boardData?.myRole as MemberRole) || MemberRole.Member;
  const policy = useMemo(() => PolicyFactory.forRole(roleEnum), [roleEnum]);
  const canManageBoard = policy.canManageBoard();
  const canManageLabels = policy.canManageLabels();

  // Kolom berurutan posisi
  const sortedColumns = useMemo(() => {
    if (!boardData) return [];
    return sortByPosition(boardData.columns).map((col) => ({
      ...col,
      tasks: col.tasks ? sortByPosition(col.tasks) : [],
    }));
  }, [boardData]);

  async function handleAddColumn(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newColName.trim();
    if (!trimmed) {
      toast.error('Nama kolom wajib diisi.');
      return;
    }
    if (trimmed.length > 40) {
      toast.error('Nama kolom maksimal 40 karakter.');
      return;
    }

    setCreatingColumn(true);
    try {
      const res = await fetch(`/api/boards/${boardId}/columns`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmed,
          isDone: newColIsDone,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json.error?.message ?? 'Gagal menambahkan kolom.');
        return;
      }
      toast.success('Kolom baru berhasil ditambahkan!');
      setNewColName('');
      setNewColIsDone(false);
      setAddColumnOpen(false);
      setRefreshKey((k) => k + 1);
    } catch {
      toast.error('Terjadi kesalahan jaringan.');
    } finally {
      setCreatingColumn(false);
    }
  }

  function handleOpenCreateTask(columnId: string) {
    setSelectedTask(null);
    setTargetColumnId(columnId);
    setTaskDialogOpen(true);
  }

  function handleOpenEditTask(task: TaskResponseData) {
    setSelectedTask(task);
    setTargetColumnId(task.columnId);
    setTaskDialogOpen(true);
  }

  function handleBoardRefresh() {
    setRefreshKey((k) => k + 1);
  }

  if (loading) {
    return (
      <main className="min-h-screen px-4 py-6 flex flex-col">
        <div className="mx-auto w-full max-w-7xl space-y-4">
          <Skeleton className="h-6 w-48" />
          <div className="flex items-center justify-between">
            <Skeleton className="h-8 w-64" />
            <div className="flex gap-2">
              <Skeleton className="h-8 w-24" />
              <Skeleton className="h-8 w-28" />
            </div>
          </div>
          {/* Kolom skeleton */}
          <div className="flex gap-4 overflow-x-auto pt-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="w-80 shrink-0 space-y-3 p-3 border rounded-xl">
                <Skeleton className="h-6 w-32" />
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-20 w-full" />
              </div>
            ))}
          </div>
        </div>
      </main>
    );
  }

  if (notFound || !boardData) {
    return (
      <main className="min-h-screen px-4 py-8">
        <div className="mx-auto w-full max-w-xl text-center">
          <Card className="p-8">
            <h2 className="text-xl font-bold">Board Tidak Ditemukan</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Papan Kanban tidak ditemukan atau Anda tidak memiliki akses ke ruang kerja ini.
            </p>
            <div className="mt-6">
              <Link href="/workspaces">
                <Button variant="outline" className="gap-2">
                  <HugeiconsIcon icon={ArrowLeft02Icon} className="size-4" />
                  Kembali ke Workspace
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex flex-col px-4 sm:px-6 py-6 overflow-hidden">
      <div className="mx-auto w-full max-w-7xl flex flex-col flex-1 gap-4">
        {/* Breadcrumb Navigasi */}
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Link
            href={`/workspaces/${boardData.workspaceId}`}
            className="hover:text-foreground flex items-center gap-1"
          >
            <HugeiconsIcon icon={ArrowLeft02Icon} className="size-3.5" />
            Kembali ke Workspace
          </Link>
          <span>/</span>
          <span className="text-foreground font-medium truncate max-w-xs">
            {boardData.board.name}
          </span>
        </div>

        {/* Header Board & Aksi */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-2">
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <HugeiconsIcon icon={KanbanIcon} className="size-6 text-primary" />
              {boardData.board.name}
            </h1>
            {boardData.board.description && (
              <p className="text-xs text-muted-foreground mt-0.5 max-w-2xl line-clamp-1">
                {boardData.board.description}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canManageLabels && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setLabelManagerOpen(true)}
                className="gap-1.5"
              >
                <HugeiconsIcon icon={Tag01Icon} className="size-3.5" />
                Kelola Label
              </Button>
            )}

            {canManageBoard && (
              <Button
                size="sm"
                onClick={() => setAddColumnOpen(true)}
                className="gap-1.5"
              >
                <HugeiconsIcon icon={Add01Icon} className="size-3.5" />
                Tambah Kolom
              </Button>
            )}
          </div>
        </div>

        {/* Kanban Board Container (Scroll Horizontal, min 360 px) */}
        <div className="flex-1 overflow-x-auto pb-6 pt-1">
          {sortedColumns.length === 0 ? (
            <Card className="p-8 text-center max-w-md mx-auto my-8">
              <p className="text-sm text-muted-foreground">Papan board ini belum memiliki kolom.</p>
              {canManageBoard && (
                <Button
                  size="sm"
                  onClick={() => setAddColumnOpen(true)}
                  className="mt-4 gap-1.5"
                >
                  <HugeiconsIcon icon={Add01Icon} className="size-3.5" />
                  Tambah Kolom Pertama
                </Button>
              )}
            </Card>
          ) : (
            <div className="flex items-start gap-4 min-w-[360px] pb-2">
              {sortedColumns.map((col) => (
                <KanbanColumn
                  key={col.id}
                  column={col}
                  tasks={col.tasks ?? []}
                  labels={boardData.labels}
                  canManageBoard={canManageBoard}
                  onAddTask={handleOpenCreateTask}
                  onSelectTask={handleOpenEditTask}
                  onRefresh={handleBoardRefresh}
                />
              ))}

              {/* Tombol Cepat Tambah Kolom di ujung board (jika canManageBoard) */}
              {canManageBoard && (
                <div className="w-72 sm:w-80 shrink-0">
                  <Button
                    variant="outline"
                    onClick={() => setAddColumnOpen(true)}
                    className="w-full h-14 border-dashed text-muted-foreground hover:text-foreground gap-2"
                  >
                    <HugeiconsIcon icon={Add01Icon} className="size-4" />
                    Tambah Kolom Baru
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Dialog Buat/Ubah Task */}
      <TaskDialog
        open={taskDialogOpen}
        onOpenChange={setTaskDialogOpen}
        task={selectedTask}
        defaultColumnId={targetColumnId}
        columns={sortedColumns}
        labels={boardData.labels}
        members={members}
        myRole={boardData.myRole}
        currentUserId={currentUserId}
        onSuccess={handleBoardRefresh}
      />

      {/* Dialog Tambah Kolom */}
      <Dialog open={addColumnOpen} onOpenChange={setAddColumnOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleAddColumn}>
            <DialogHeader>
              <DialogTitle>Tambah Kolom Baru</DialogTitle>
              <DialogDescription>
                Kolom baru akan ditempatkan di posisi paling kanan board.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="add-column-name">
                  Nama Kolom <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="add-column-name"
                  placeholder="Contoh: Review, QA, Selesai"
                  value={newColName}
                  onChange={(e) => setNewColName(e.target.value)}
                  maxLength={40}
                  disabled={creatingColumn}
                  required
                  autoFocus
                />
                <p className="text-xs text-muted-foreground">1-40 karakter.</p>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="add-column-done"
                  checked={newColIsDone}
                  onChange={(e) => setNewColIsDone(e.target.checked)}
                  disabled={creatingColumn}
                  className="rounded border-input text-primary focus:ring-ring size-4"
                />
                <Label htmlFor="add-column-done" className="cursor-pointer text-xs">
                  Tandai sebagai kolom selesai (is_done)
                </Label>
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddColumnOpen(false)}
                disabled={creatingColumn}
              >
                Batal
              </Button>
              <Button type="submit" disabled={creatingColumn}>
                {creatingColumn ? 'Menambahkan...' : 'Tambah Kolom'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Kelola Label Workspace */}
      <LabelManager
        open={labelManagerOpen}
        onOpenChange={setLabelManagerOpen}
        workspaceId={boardData.workspaceId}
        labels={boardData.labels}
        onLabelsChanged={handleBoardRefresh}
      />
    </main>
  );
}

/**
 * Komponen Klien Papan Kanban /boards/[id] (M3 + M4 drag-and-drop).
 * Menampilkan kolom horizontal berurutan posisi, kartu task, dialog task,
 * dialog tambah kolom, dan dialog kelola label.
 * View memanggil Route Handlers via fetch (tanpa Supabase langsung).
 * Hak akses dievaluasi melalui PolicyFactory.forRole(myRole).
 * M4: DndContext + sensor, onDragEnd optimistik + rollback, announcements ID.
 */

'use client';

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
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
import { ExportReportButton } from '@/components/kanban/ExportReportButton';
import { TaskCard } from '@/components/kanban/TaskCard';
import { TaskFilterBar } from '@/components/kanban/TaskFilterBar';
import {
  sortByPosition,
  applyMove,
  resolveDropIndex,
  isBelowMidpoint,
  type KanbanColumnLocal,
} from '@/lib/utils/kanban';
import { filterTasks, type TaskFilter } from '@/lib/utils/taskFilter';
import { EMPTY_TASK_FILTER, isTaskFilterActive } from '@/lib/utils/taskFilterUi';
import { PolicyFactory } from '@/domain/factories/PolicyFactory';
import { MemberRole } from '@/domain/enums/MemberRole';
import {
  DndContext,
  MouseSensor,
  TouchSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  DragOverlay,
  closestCenter,
  type Announcements,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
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

// Konversi ColumnResponseData -> KanbanColumnLocal untuk logika murni
function toKanbanColumns(columns: ColumnResponseData[]): KanbanColumnLocal[] {
  return columns.map((col) => ({
    id: col.id,
    tasks: (col.tasks ?? []).map((t) => ({
      id: t.id,
      columnId: t.columnId,
      position: t.position,
      title: t.title,
    })),
    name: col.name,
    isDone: col.isDone,
    boardId: col.boardId,
    createdAt: col.createdAt,
  }));
}

// Konversi balik untuk render (menggunakan data server sebagai source of truth untuk properti lain)
function mergeColumnsForRender(
  serverColumns: ColumnResponseData[],
  localColumns: KanbanColumnLocal[],
): ColumnResponseData[] {
  // Bangun Map id -> task penuh dari SEMUA task server (lintas kolom)
  const serverTaskMap = new Map<string, TaskResponseData>();
  for (const sc of serverColumns) {
    for (const st of sc.tasks ?? []) {
      serverTaskMap.set(st.id, st);
    }
  }

  const localMap = new Map(localColumns.map((c) => [c.id, c]));
  return serverColumns.map((sc) => {
    const lc = localMap.get(sc.id);
    if (!lc) return sc;
    return {
      ...sc,
      tasks: lc.tasks
        .map((lt) => {
          const st = serverTaskMap.get(lt.id);
          if (!st) return null; // task tidak ada di server -> buang
          return { ...st, position: lt.position, columnId: lt.columnId };
        })
        .filter((t): t is TaskResponseData => t !== null),
    };
  });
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

  // M4: State lokal untuk kolom (single source of truth untuk drag)
  // Gunakan refreshKey sebagai key untuk reset saat board refresh
  const [localColumns, setLocalColumns] = useState<KanbanColumnLocal[]>(() =>
    boardData ? toKanbanColumns(boardData.columns) : [],
  );
  const [isMoving, setIsMoving] = useState(false);
  const isMovingRef = useRef<boolean>(false);
  const [activeId, setActiveId] = useState<string | null>(null);

  // M6 fase B: filter tampilan di state komponen (bukan sumber kebenaran data)
  const [filter, setFilter] = useState<TaskFilter>(EMPTY_TASK_FILTER);

  // Sinkronkan localColumns saat boardData berubah (refresh)
  // Gunakan ref untuk menghindari setState di effect pada mount awal
  const initializedRef = useRef(false);
  useEffect(() => {
    if (boardData && initializedRef.current) {
      setLocalColumns(toKanbanColumns(boardData.columns));
    }
    initializedRef.current = true;
  }, [boardData, refreshKey]);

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

  // Kolom untuk render: gabungkan data server (properti lengkap) dengan posisi lokal
  const sortedColumns = useMemo(() => {
    if (!boardData) return [];
    const merged = mergeColumnsForRender(boardData.columns, localColumns);
    return sortByPosition(merged).map((col) => ({
      ...col,
      tasks: col.tasks ? sortByPosition(col.tasks) : [],
    }));
  }, [boardData, localColumns]);

  // M6 fase B: tampilan tersaring DITURUNKAN dari sortedColumns; state sumber tidak diubah.
  const hasActiveFilter = isTaskFilterActive(filter);
  const doneColumnIds = useMemo(
    () => new Set(sortedColumns.filter((col) => col.isDone).map((col) => col.id)),
    [sortedColumns],
  );
  const filteredColumns = useMemo(() => {
    // "Sekarang" dihitung ulang tiap filter/data berubah agar overdue/soon akurat.
    const now = new Date();
    return sortedColumns.map((col) => ({
      ...col,
      tasks: filterTasks(col.tasks ?? [], filter, doneColumnIds, now),
    }));
  }, [sortedColumns, filter, doneColumnIds]);
  const filteredTaskCount = filteredColumns.reduce(
    (total, col) => total + (col.tasks?.length ?? 0),
    0,
  );
  const totalTaskCount = sortedColumns.reduce(
    (total, col) => total + (col.tasks?.length ?? 0),
    0,
  );

  // Active task untuk DragOverlay
  const activeTask = useMemo(() => {
    if (!activeId) return null;
    return sortedColumns.flatMap((c) => c.tasks).find((t) => t.id === activeId) ?? null;
  }, [activeId, sortedColumns]);

  // Kolom asal task yang sedang di-drag (untuk indikator deadline di DragOverlay).
  const activeTaskIsDone = useMemo(
    () => sortedColumns.find((c) => c.id === activeTask?.columnId)?.isDone ?? false,
    [activeTask, sortedColumns],
  );

  // Sensor setup untuk dnd-kit
  const sensors = useSensors(
    useSensor(MouseSensor, {
      activationConstraint: { distance: 8 }, // klik tetap buka dialog
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 200, tolerance: 5 }, // scroll layar sentuh tetap jalan
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  // Announcements Bahasa Indonesia untuk aksesibilitas
  const announcements: Announcements = {
    onDragStart: ({ active }) => {
      const task = localColumns.flatMap((c) => c.tasks).find((t) => t.id === active.id);
      const title = task?.title ?? String(active.id);
      return `Angkat task ${title}`;
    },
    onDragMove: ({ over }) => {
      if (!over) return 'Di area kosong';
      // Cek apakah over adalah kolom
      const col = localColumns.find((c) => c.id === over.id);
      if (col) return `Di atas kolom ${col.name}`;
      const task = localColumns.flatMap((c) => c.tasks).find((t) => t.id === over.id);
      const title = task?.title ?? String(over.id);
      return `Di atas task ${title}`;
    },
    onDragOver: ({ over }) => {
      if (!over) return 'Di area kosong';
      const col = localColumns.find((c) => c.id === over.id);
      if (col) return `Di atas kolom ${col.name}`;
      const task = localColumns.flatMap((c) => c.tasks).find((t) => t.id === over.id);
      const title = task?.title ?? String(over.id);
      return `Di atas task ${title}`;
    },
    onDragEnd: ({ over }) => {
      if (!over) return 'Dilepas di area kosong';
      const col = localColumns.find((c) => c.id === over.id);
      if (col) return `Dilepas di atas kolom ${col.name}`;
      const task = localColumns.flatMap((c) => c.tasks).find((t) => t.id === over.id);
      const title = task?.title ?? String(over.id);
      return `Dilepas di atas task ${title}`;
    },
    onDragCancel: ({ active }) => {
      const task = localColumns.flatMap((c) => c.tasks).find((t) => t.id === active.id);
      const title = task?.title ?? String(active.id);
      return `Drag dibatalkan untuk task ${title}`;
    },
  };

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

  // M4: Handle drag end - optimistic update + API call + rollback
  const handleDragEnd = useCallback(
    async (event: DragEndEvent) => {
      // Guard: tolak drag baru jika move sedang berlangsung
      if (isMovingRef.current) {
        setActiveId(null);
        return;
      }

      const { active, over } = event;
      if (!over || active.id === over.id) {
        setActiveId(null);
        return;
      }

      const overId = over.id as string;
      const activeIdStr = active.id as string;

      // Hitung isBelowOver dari event.active.rect.current.translated dan over.rect; bila translated null -> false
      const translated = event.active.rect.current.translated;
      const isBelowOver = translated ? isBelowMidpoint(translated, over.rect) : false;

      const dropResult = resolveDropIndex({
        columns: localColumns,
        activeId: activeIdStr,
        overId,
        isBelowOver,
      });

      if (!dropResult) {
        setActiveId(null);
        return;
      }

      const { columnId: toColumnId, index } = dropResult;

      // Cek apakah posisi benar-benar berubah
      const taskInCol = localColumns.flatMap((c) => c.tasks).find((t) => t.id === activeIdStr);
      if (taskInCol && taskInCol.columnId === toColumnId) {
        const targetCol = localColumns.find((c) => c.id === toColumnId);
        if (targetCol) {
          const currentIndex = targetCol.tasks.findIndex((t) => t.id === activeIdStr);
          if (currentIndex === index) {
            setActiveId(null);
            return; // tidak berubah
          }
        }
      }

      // Optimistic update
      const snapshot = localColumns;
      setLocalColumns(applyMove(localColumns, activeIdStr, toColumnId, index));
      setIsMoving(true);
      isMovingRef.current = true;

      try {
        const res = await fetch(`/api/tasks/${activeIdStr}/move`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ columnId: toColumnId, index }),
          credentials: 'same-origin',
        });

        const json = await res.json();
        if (!res.ok || !json.ok) {
          throw new Error(json.error?.message ?? 'Gagal memindahkan task.');
        }

        // Sukses: replace task dengan data dari server (posisi dari server)
        const serverTask = json.data as TaskResponseData;
        setLocalColumns((prev) => {
          const newCols = prev.map((c) => ({
            ...c,
            tasks: c.tasks.map((t) =>
              t.id === activeIdStr
                ? { ...t, position: serverTask.position, columnId: serverTask.columnId }
                : t,
            ),
          }));
          return newCols;
        });
      } catch {
        // Gagal: rollback + toast (SELALU pesan fallback)
        setLocalColumns(snapshot);
        toast.error('Gagal memindahkan task. Posisi dikembalikan.');
      } finally {
        setIsMoving(false);
        isMovingRef.current = false;
        setActiveId(null);
      }
    },
    [localColumns],
  );

  if (loading) {
    return (
      <main className="min-h-screen px-4 sm:px-6 py-6 flex flex-col">
        <div className="mx-auto w-full max-w-7xl space-y-4">
          <Skeleton className="h-10 w-44" />
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Skeleton className="h-8 w-56" />
            <div className="flex flex-wrap gap-2">
              <Skeleton className="h-10 w-24" />
              <Skeleton className="h-10 w-28" />
            </div>
          </div>
          {/* Kolom skeleton */}
          <div className="flex gap-4 overflow-x-auto pt-2 pb-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="min-w-72 w-72 sm:w-80 shrink-0 space-y-3 p-3 border border-border rounded-[18px] bg-secondary/70">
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
      <main className="min-h-screen px-4 sm:px-6 py-8">
        <div className="mx-auto w-full max-w-xl text-center">
          <Card className="rounded-[18px] p-8 space-y-4">
            <h2 className="text-xl font-heading font-semibold">Board Tidak Ditemukan</h2>
            <p className="text-sm text-muted-foreground">
              Papan Kanban tidak ditemukan atau Anda tidak memiliki akses ke ruang kerja ini.
            </p>
            <div className="pt-2">
              <Link href="/workspaces" className="inline-flex">
                <Button variant="outline" className="h-10 gap-2">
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
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={(event) => setActiveId(event.active.id as string)}
      onDragCancel={() => setActiveId(null)}
      onDragEnd={handleDragEnd}
      accessibility={{ announcements }}
    >
      {/* Indikator halus saat move berlangsung */}
      {isMoving && (
        <div className="fixed top-4 right-4 z-50 px-3 py-2 text-xs font-medium bg-primary text-primary-foreground rounded-xl shadow-lg motion-safe:animate-pulse">
          Menyimpan posisi...
        </div>
      )}

      <main className="min-h-screen flex flex-col px-4 sm:px-6 py-6 overflow-x-hidden">
        <div className="mx-auto w-full max-w-7xl flex flex-col flex-1 gap-4">
          {/* Breadcrumb Navigasi */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            <Link
              href={`/workspaces/${boardData.workspaceId}`}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-md px-1 -ml-1 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-safe:transition-colors"
            >
              <HugeiconsIcon icon={ArrowLeft02Icon} className="size-4 shrink-0" />
              Kembali ke Workspace
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-foreground font-medium truncate max-w-[200px] sm:max-w-xs">
              {boardData.board.name}
            </span>
          </div>

          {/* Header Board & Aksi */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between pb-2">
            <div className="min-w-0 space-y-1">
              <h1 className="text-2xl font-heading font-semibold tracking-tight flex items-center gap-2 min-w-0">
                <HugeiconsIcon icon={KanbanIcon} className="size-6 shrink-0 text-primary" />
                <span className="truncate break-words">{boardData.board.name}</span>
              </h1>
              {boardData.board.description && (
                <p className="text-sm text-muted-foreground max-w-2xl line-clamp-2">
                  {boardData.board.description}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <ExportReportButton boardId={boardId} />

              {canManageLabels && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setLabelManagerOpen(true)}
                  className="h-10 gap-1.5"
                >
                  <HugeiconsIcon icon={Tag01Icon} className="size-4" />
                  Kelola Label
                </Button>
              )}

              {canManageBoard && (
                <Button
                  size="sm"
                  onClick={() => setAddColumnOpen(true)}
                  className="h-10 gap-1.5"
                >
                  <HugeiconsIcon icon={Add01Icon} className="size-4" />
                  Tambah Kolom
                </Button>
              )}
            </div>
          </div>

          {/* Filter Task (M6 fase B) */}
          <TaskFilterBar
            filter={filter}
            onChange={setFilter}
            columns={sortedColumns}
            labels={boardData.labels}
            members={members}
            resultCount={filteredTaskCount}
            totalCount={totalTaskCount}
          />

          {hasActiveFilter && (
            <p className="text-sm text-muted-foreground" role="status">
              Urutan tidak dapat diubah saat filter aktif. Reset filter untuk memindahkan task.
            </p>
          )}

          {/* Kanban Board Container (Scroll Horizontal, min 360 px) */}
          <div className="flex-1 overflow-x-auto pb-8 pt-1">
            {hasActiveFilter && filteredTaskCount === 0 && (
              <div className="mb-4 rounded-xl border border-dashed border-border bg-muted/20 p-6 text-center">
                <p className="text-sm text-muted-foreground">
                  Tidak ada task yang cocok dengan filter.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3 h-10"
                  onClick={() => setFilter(EMPTY_TASK_FILTER)}
                >
                  Reset filter
                </Button>
              </div>
            )}
            {sortedColumns.length === 0 ? (
              <Card className="rounded-[18px] p-8 text-center max-w-md mx-auto my-8 space-y-4">
                <p className="text-sm text-muted-foreground">Papan board ini belum memiliki kolom.</p>
                {canManageBoard && (
                  <Button
                    size="sm"
                    onClick={() => setAddColumnOpen(true)}
                    className="h-10 gap-1.5"
                  >
                    <HugeiconsIcon icon={Add01Icon} className="size-4" />
                    Tambah Kolom Pertama
                  </Button>
                )}
              </Card>
            ) : (
              <div className="flex items-start gap-4 min-w-[360px] pb-3">
                {filteredColumns.map((col) => (
                  <KanbanColumn
                    key={col.id}
                    column={col}
                    tasks={col.tasks ?? []}
                    dragDisabled={hasActiveFilter}
                    labels={boardData.labels}
                    canManageBoard={canManageBoard}
                    onAddTask={handleOpenCreateTask}
                    onSelectTask={handleOpenEditTask}
                    onRefresh={handleBoardRefresh}
                  />
                ))}

                {/* Tombol Cepat Tambah Kolom di ujung board (jika canManageBoard) */}
                {canManageBoard && (
                  <div className="min-w-72 w-72 sm:w-80 shrink-0">
                    <Button
                      variant="outline"
                      onClick={() => setAddColumnOpen(true)}
                      className="w-full h-14 border-dashed text-sm text-muted-foreground hover:text-foreground gap-2 motion-safe:transition-colors"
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
                <DialogDescription className="text-sm">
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
                  <Label htmlFor="add-column-done" className="cursor-pointer text-sm">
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

        {/* DragOverlay untuk dnd-kit - render di luar main agar di atas semua */}
        <DragOverlay>
          {activeTask ? (
            <div className="w-72 sm:w-80 opacity-90 pointer-events-none">
              <TaskCard
                task={activeTask}
                labels={boardData.labels}
                isDone={activeTaskIsDone}
                onClick={() => {}}
              />
            </div>
          ) : null}
        </DragOverlay>
      </main>
    </DndContext>
  );
}
/**
 * Mockup papan Kanban dekoratif untuk landing page.
 * Murni markup + token tema, non-interaktif, disembunyikan dari pembaca layar.
 */

const columns = [
  {
    title: 'To Do',
    dot: 'bg-muted-foreground/50',
    tasks: [
      { title: 'Rancang halaman landing', meta: 'Deadline 12 Des' },
      { title: 'Kumpulkan referensi desain', meta: '1 komentar' },
    ],
  },
  {
    title: 'In Progress',
    dot: 'bg-primary',
    tasks: [{ title: 'Susun papan Kanban', meta: '2 komentar' }],
  },
  {
    title: 'Done',
    dot: 'bg-chart-2',
    tasks: [
      { title: 'Tentukan struktur workspace', meta: 'Selesai' },
      { title: 'Atur peran anggota tim', meta: 'Selesai' },
    ],
  },
];

export function KanbanMockup() {
  return (
    <div
      aria-hidden="true"
      className="w-full select-none rounded-xl border border-border bg-card p-3 shadow-xs sm:p-4"
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <p className="font-heading text-sm font-semibold">Papan Produk</p>
          <p className="text-xs text-muted-foreground">Workspace Tim SyncSpace</p>
        </div>
        <div className="flex -space-x-1.5">
          <span className="size-6 rounded-full border-2 border-card bg-primary/20" />
          <span className="size-6 rounded-full border-2 border-card bg-chart-2/20" />
          <span className="size-6 rounded-full border-2 border-card bg-chart-4/20" />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {columns.map((column) => (
          <div key={column.title} className="min-w-0 rounded-lg bg-muted/50 p-2">
            <div className="mb-2 flex items-center gap-2 px-1">
              <span className={`size-2 rounded-full ${column.dot}`} />
              <p className="text-xs font-medium">{column.title}</p>
              <span className="ml-auto text-xs text-muted-foreground">
                {column.tasks.length}
              </span>
            </div>
            <div className="flex flex-col gap-2">
              {column.tasks.map((task, index) => (
                <div
                  key={task.title}
                  className={
                    index > 0
                      ? 'hidden rounded-md border border-border bg-card p-2 shadow-xs sm:block'
                      : 'rounded-md border border-border bg-card p-2 shadow-xs'
                  }
                >
                  <p className="text-xs leading-snug font-medium">{task.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{task.meta}</p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

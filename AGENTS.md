# AGENTS.md - Aturan untuk AI Agent di proyek SyncSpace

Proyek: SyncSpace (Next.js + TypeScript + Supabase), tugas UAS PBO. Acuan utama: `docs/PRD_SyncSpace.md`, `schema.sql`, dan diagram di `docs/diagram/`.

## Pembagian Peran Tim
- **Antigravity (`agy`):** Arsitek utama, validasi kesesuaian PRD/diagram/`schema.sql`, debugging kompleks, code review akhir.
- **OpenCode (`opencode`):** Implementasi fitur sesuai PRD, unit test Vitest, styling, dan perbaikan lint/build.
- **GitHub Copilot (`copilot`):** Eksekusi perintah terminal (`npm run lint/test/build`), manajemen Git commit kecil, dan cek integrasi.

## Status Terkini
- Tanggal: 2 Des 2026. Kode BEKU di commit 1cf7308 (origin/main). HEAD lokal 29798ad (hanya PRD).
- Fase sekarang: Class Diagram + ERD final (docs/diagram/), lalu laporan, lalu polesan gaya UI.
- Pemilik: Diandra. Pembagian agen: lihat tabel di bawah. Agen mencatat progres di baris "Log" (satu baris per sesi: tanggal, agen, berkas disentuh, hasil).

| Tugas | Agen | Cakupan berkas | Boleh ubah src/? |
|---|---|---|---|
| Verifikasi anggota diagram vs kode (read-only) | copilot | baca src/, tulis docs/diagram/verifikasi.md | Tidak |
| Render PlantUML + cek visual | opencode | docs/diagram/*.puml, *.png, *.svg, *.pdf | Tidak |
| Polesan gaya UI M8 | lihat tabel "Status Terkini (M8 UI)" di bawah | sesuai UI_PLAN.md | Hanya gaya |

Log:
- 2026-12-04 | agy + opencode + copilot | Integrasi tema & gaya visual `D:\syncspace\ui_buatanTeman` ke layer presentasional (`globals.css`, `layout.tsx`, `ThemeToggle.tsx`, `components/ui/*`, Landing, Auth, DashboardHeader, Dashboard, Workspaces, Kanban, Documents, Notifications, Settings) | `npm run lint`, `npm test` (659/659), `npm run build` hijau; 0 perubahan domain/API/ERD.

## Status Terkini (M8 UI)
Acuan: `docs/ui/UI_PLAN.md`. Perbarui baris tahap terkait setiap selesai bekerja.

| Tahap | Status | Agen | Berkas disentuh | Langkah berikutnya | Tanggal |
|---|---|---|---|---|---|
| 1. Token & `components/ui` | [x] | agy | `src/app/globals.css`, `src/components/ui/{button,input,textarea,select,badge,card,dialog,label,skeleton,sonner}.tsx`, `docs/ui/UI_PLAN.md` | Lanjut Tahap 2 (`opencode`): bangun landing statis `src/app/page.tsx` sesuai Section 3 `UI_PLAN.md` | 2026-12-03 |
| 2. Landing `/` | [x] | opencode | `src/app/page.tsx`, `src/components/landing/KanbanMockup.tsx`, `AGENTS.md` | Lanjut Tahap 3 (`opencode`): polesan gaya `/login` dan `/register` | 2026-12-04 |
| 3. Login & Register | [x] | opencode | `src/app/(auth)/login/page.tsx`, `src/app/(auth)/register/page.tsx`, `src/components/auth/AuthShell.tsx`, `AGENTS.md` | Lanjut Tahap 5 (`opencode`): polesan `/workspaces` | 2026-12-04 |
| 4. Dashboard | [x] | opencode | `src/app/(dashboard)/dashboard/page.tsx`, `src/components/analytics/DashboardOverview.tsx`, `src/components/analytics/StatSummaryCards.tsx`, `AGENTS.md` | Lanjut Tahap 5 (`opencode`): polesan `/workspaces` | 2026-12-04 |
| 5. Daftar Workspace | [x] | opencode | `src/app/(dashboard)/workspaces/page.tsx`, `AGENTS.md` | Lanjut Tahap 6 (`opencode`): detail `/workspaces/[id]` | 2026-12-04 |
| 6. Detail Workspace | [x] | agy | `src/app/(dashboard)/workspaces/[id]/WorkspaceDetailClient.tsx`, `src/components/kanban/BoardList.tsx`, `src/components/analytics/WorkspaceAnalyticsPanel.tsx`, `src/components/analytics/TasksByColumnChart.tsx`, `src/components/collaboration/ActivityFeed.tsx`, `AGENTS.md` | Lanjut Tahap 7 (`opencode`): polesan `/boards/[id]` + komponen kanban | 2026-12-04 |
| 7. Board & Dialog Task | [x] | agy | 7a dan 7b selesai: `src/components/kanban/{TaskCard,KanbanColumn,SortableTaskCard,TaskFilterBar,ExportReportButton,LabelManager,TaskDialog}.tsx`, `src/app/(dashboard)/boards/[id]/BoardClient.tsx`, `src/components/collaboration/CommentSection.tsx`, `AGENTS.md` | Lanjut Tahap 8 (`opencode`): polesan `/workspaces/[id]/documents` & `[docId]` | 2026-12-04 |
| 8. Dokumen | [x] | agy | `src/components/documents/{DocumentList,DocumentEditor}.tsx`, `AGENTS.md` | Lanjut Tahap 10 (`agy` / `copilot`): audit akhir & verifikasi | 2026-12-04 |
| 9. Notifikasi, Settings, Header, Boundary | [x] | agy | `src/app/(dashboard)/notifications/NotificationsClient.tsx`, `src/app/(dashboard)/settings/{page,SettingsForm}.tsx`, `src/app/{not-found,loading,error}.tsx`, `src/components/layout/{DashboardHeader,LogoutButton}.tsx`, `AGENTS.md` | Lanjut Tahap 10 (`agy` / `copilot`): audit akhir & verifikasi | 2026-12-04 |
| 10. Audit akhir & verifikasi | [ ] | agy / copilot | - | Audit konsistensi, kontras canvas, 360 px, console, screenshot | - |

## Aturan Kolaborasi Multi-Agen
- Kode beku. Dilarang menambah/menghapus kelas, method, tabel, kolom, policy.
- Satu agen satu cakupan berkas; jangan menyentuh berkas di luar tabel.
- Dilarang commit, push, merge, membuat worktree. Pemilik yang commit.
- Delegasi antaragen lewat skill delegate/orchestrate harus menyebut cakupan berkas dan larangan di atas.
- Kueri Context7/Composio: topik dokumentasi saja, tanpa kode proyek atau data sensitif.
- Jangan membaca .env.local. Jangan mengubah AGENTS.md di luar bagian "Status Terkini".

## Cara kerja
- Kerjakan **satu milestone per sesi** (PRD Bagian 13). Jangan mengerjakan fitur di luar PRD Bagian 3.1 dan 5.
- Sebelum menulis kode, baca bagian PRD yang relevan dan ringkas rencanamu dalam 3-5 baris.
- Jika PRD, diagram, atau `schema.sql` bertentangan dengan permintaan, **berhenti dan tanyakan**. Jangan mengubahnya diam-diam.
- Jangan mengarang nama file, tabel, kolom, atau kelas. Pakai nama di PRD Bagian 8.1 dan `schema.sql`.
- Setelah selesai jalankan `npm run lint`, `npm test`, `npm run build`. Perbaiki sampai hijau, lalu ringkas: file yang dibuat/diubah, cara mengujinya, dan apa yang belum selesai.
- Jangan menyatakan fitur selesai jika belum diuji.

## Arsitektur (MVC + Layered) - wajib
Alur: View -> Controller (`src/app/api/**/route.ts` + `src/controllers`) -> Service -> Repository -> Supabase.
- View/komponen **tidak** memanggil Supabase untuk data aplikasi; mereka memanggil API.
- Controller hanya: ambil sesi, validasi input (zod), panggil Service, ubah `Result` menjadi respons HTTP.
- Service berisi aturan bisnis dan pengecekan izin lewat `PolicyFactory.forRole(role)`. Service bergantung pada **interface** repository, bukan implementasi Supabase.
- Repository satu-satunya tempat query Supabase. Memakai klien milik pengguna (RLS berlaku).
- `SupabaseAdminClient` (Singleton, `src/lib/supabase/admin.ts`) hanya untuk mencari pengguna berdasarkan email. Jangan dipakai untuk melewati RLS.
- `SUPABASE_SERVICE_ROLE_KEY` hanya di server. Jangan pernah dikirim ke browser atau di-commit.

## Aturan OOP
- Entitas di `src/domain/entities`: state `private`, perubahan lewat method yang memvalidasi (contoh `TaskCard.changePriority`, `moveToColumn`, `isOverdue(now, isDone)`).
- Interface: `Repository<T>`, `TaskRepository`, `ActivityLogRepository`, `ReportExporter`.
- Abstract class: `SupabaseBaseRepository<T>`, `PermissionPolicy`. Turunan: `SupabaseTaskRepository`, `OwnerPolicy`, `AdminPolicy`, `MemberPolicy`.
- Polimorfisme: `ReportExporter` (`CsvReportExporter`, `TextReportExporter`) dan `PermissionPolicy`.
- Dilarang: `if (role === 'admin')` tersebar di banyak tempat. Semua izin lewat `PermissionPolicy`.
- Jangan membuat pewarisan atau abstraksi yang tidak ada di diagram.

## Kontrak
- Semua Service mengembalikan `Result<T>`; kode error: `VALIDATION_ERROR`, `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `INTERNAL` (HTTP 400/401/403/404/409/500).
- Jangan membocorkan pesan error mentah Supabase ke pengguna. Pesan untuk pengguna berbahasa Indonesia.
- Validasi di tiga lapis: form, zod di Controller, constraint database.
- Hak akses harus sama di UI, `PermissionPolicy`, dan RLS (PRD Bagian 4).

## Gaya kode
- TypeScript strict; hindari `any`. Nama berkas entitas: PascalCase (`TaskCard.ts`); lainnya kebab/camel sesuai Next.js.
- Teks UI: kalimat Indonesia, istilah teknis Inggris (Workspace, Board, Task, Dashboard, Deadline).
- Dark dan Light mode harus bekerja; layar minimal 360 px.
- Tulis unit test (Vitest) untuk domain, policy, exporter, analytics, dan logika posisi. Uji Service dengan repository palsu in-memory.
- Komentar singkat berbahasa Indonesia hanya untuk logika yang tidak jelas.

## Git
- Commit kecil dengan pesan jelas, misal `feat(task): tambah pindah task dengan posisi numeric`.
- Jangan commit `.env.local`. Selalu perbarui `.env.example` (tanpa nilai) jika menambah variabel.
- Jangan mengubah `schema.sql` tanpa izin; jika perlu perubahan, usulkan SQL-nya dan jelaskan dampaknya pada diagram.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# AGENTS.md - Aturan untuk AI Agent (OpenCode) di proyek SyncSpace

Proyek: SyncSpace (Next.js + TypeScript + Supabase), tugas UAS PBO. Acuan utama: `docs/PRD_SyncSpace.md`, `schema.sql`, dan diagram di `docs/diagram/`.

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

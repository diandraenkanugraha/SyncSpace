# PRD SyncSpace v1.0

**Collaborative Workspace & Kanban Management System** - *One Space. Every Idea. Every Task.*
UAS PBO - Kelompok 1, INF 3 A - Ketua/pengembang: Diandra Enka Nugraha
Dibuat: 8 November 2026, diperbarui 10 November 2026 - Status: siap dieksekusi oleh OpenCode (semua fitur masih **Rancangan** sampai ada bukti implementasi)
Tenggat: presentasi rencana 10 November 2026 (selesai); **UAS 8 Desember 2026**.

Dokumen ini adalah acuan tunggal untuk membangun aplikasi. Diagram (21 PNG + PlantUML) dan `schema.sql` adalah lampirannya. Jika kode bertentangan dengan dokumen ini, **tanyakan dulu**, jangan diam-diam mengubah.

---

## 0. Cara memakai dokumen ini (untuk OpenCode)

1. Taruh `PRD_SyncSpace.md`, `AGENTS.md`, `schema.sql`, dan folder `diagram/` di repo (`/docs` dan root).
2. Kerjakan **satu milestone per sesi** (Bagian 13). Mulai setiap sesi dengan: "Baca AGENTS.md dan Bagian X PRD, lalu kerjakan milestone Mx."
3. Setelah tiap milestone: jalankan `npm run lint`, `npm test`, `npm run build`, lalu commit.
4. Jangan mengerjakan fitur di luar Bagian 4. Fitur ditunda ada di Bagian 3.2.

---

## 1. Ringkasan produk

SyncSpace menyatukan dokumen, workspace, dan Kanban dalam satu aplikasi web untuk mahasiswa, kelompok proyek, dan tim kecil. Pengguna membuat workspace, mengelola task di Kanban (drag-and-drop), berkomentar, memantau deadline dan progres, serta mengekspor laporan CSV/TXT.

**Sasaran proyek**
- Aplikasi berjalan online (Vercel) dan dapat didemokan ke dosen.
- OOP diterapkan benar: Encapsulation, Abstraction, Inheritance, Polymorphism, plus Generics dan File Handling.
- Arsitektur MVC + Layered konsisten dengan diagram.
- Seluruh fitur MVP (Bagian 4) selesai dan lolos pengujian (Bagian 12).

**Bukan sasaran:** aplikasi mobile native, realtime, email otomatis, reminder terjadwal, rich text, 3D.

## 2. Keputusan teknis final

| Hal | Keputusan |
|---|---|
| Framework | Next.js (App Router, `src/`), versi stabil terbaru saat setup, dicatat di package.json |
| Bahasa | TypeScript (strict) |
| UI | Tailwind CSS + shadcn/ui, dark/light via class `dark` (next-themes) |
| Backend | Supabase (PostgreSQL + Auth + RLS) |
| Controller | **Route Handlers** di `src/app/api/**/route.ts` |
| Akses data | Repository memakai **klien Supabase milik pengguna** (RLS berlaku). Klien admin (Singleton) hanya untuk mencari pengguna berdasarkan email |
| Auth | Email + password, tanpa verifikasi email (dimatikan di Supabase), sesi cookie lewat `@supabase/ssr` |
| Drag-and-drop | dnd-kit |
| Validasi | zod (tambahan) |
| Grafik | recharts (tambahan) |
| Pengujian | Vitest (unit), checklist manual (E2E) |
| Hosting | Vercel (auto-deploy dari GitHub `main`) |
| Bahasa UI | Campuran: kalimat Indonesia, istilah teknis Inggris (Workspace, Board, Task, Dashboard, Deadline) |
| Package manager | npm |
| Ditunda dari rancangan awal | Motion, Three.js/R3F (dekoratif; tambah hanya jika semua milestone selesai) |

### 2.1 Perubahan terhadap rancangan sebelumnya (disetujui pemilik proyek, 10 November 2026)

| # | Perubahan | Alasan |
|---|---|---|
| 1 | `profiles` mendapat kolom `email` (unik) | Dibutuhkan untuk "tambah anggota via email"; class `User` sudah punya `email` |
| 2 | Pengalihan kepemilikan Owner **ditunda**; satu workspace punya tepat satu Owner tetap | Menyederhanakan aturan; UC-20 hanya mengubah peran antara Admin dan Member |
| 3 | Akun baru otomatis mendapat satu **Workspace Pribadi** (`type = personal`, hanya satu anggota) | Pengguna baru langsung punya tempat bekerja |
| 4 | Board wajib punya minimal 1 kolom; kolom yang masih berisi task tidak bisa dihapus | Konsisten dengan ERD (`||--|{`) |
| 5 | Hak Admin menambah anggota hanya sebagai Member; Owner bisa menambah Admin | Perubahan peran adalah hak Owner |

### 2.2 Perubahan selama implementasi M0-M1 (disetujui pemilik proyek, 11-12 November 2026)

| # | Perubahan | Alasan |
|---|---|---|
| 1 | Endpoint `GET /api/health` ditambahkan (publik, tanpa sesi). Berkas `lib/supabase/health.ts` boleh memanggil Supabase langsung | Bukti infrastruktur M0 (koneksi Supabase dan region Vercel). Bukan data aplikasi |
| 2 | Kelas tambahan M1: `ProfileRepository`, `AuthRepository` (interface), `SupabaseProfileRepository`, `SupabaseAuthRepository`, `AuthService`, `ProfileService` | Registrasi, login, dan profil harus lewat Service dan Repository, konsisten dengan arsitektur berlapis |
| 3 | Next.js 16 memakai `src/proxy.ts` (pengganti `middleware.ts`); logika sesi ada di `lib/supabase/proxy.ts`. Pengecekan sesi memakai `getClaims()` di semua tempat (proxy, Server Component, Controller) | Konvensi Next.js 16 dan pola resmi `@supabase/ssr` |
| 4 | `lib/supabase/session.ts` (pembaca sesi untuk Controller) dan `lib/supabase/proxy.ts` memanggil Supabase Auth langsung di luar Repository | Hanya memverifikasi identitas (claims), tidak membaca data aplikasi. **Pengecualian ini disetujui pemilik pada 12 November 2026** |
| 5 | `POST /api/auth/logout` idempoten: selalu membalas sukses, tidak mewajibkan sesi | Pengguna yang sesinya habis tetap bisa membersihkan cookie |
| 6 | Dependensi `sonner` (toast) ditambahkan. Konfigurasi Vitest memakai `pool: 'threads'` dan `fileParallelism: false` | Toast diwajibkan US-H2. Konfigurasi test ditambahkan karena kegagalan spawn worker yang dilaporkan agen; belum terbukti terjadi di mesin pemilik |

## 3. Ruang lingkup

### 3.1 MVP (akan dibangun)
A Auth dan profil, B Workspace dan anggota, C Dokumen (teks biasa), D Kanban, E Kolaborasi (komentar, activity log, notifikasi in-app), F Deadline, G Cari/filter/analytics, H Antarmuka (tema, responsif, toast, skeleton), I Ekspor laporan.

### 3.2 Ditunda
Rich text dan autosave, folder bertingkat, undangan via link/email, lampiran file, realtime, email, reminder terjadwal, animasi lanjutan, 3D, dashboard kustom, pengalihan Owner, ekspor PDF.

## 4. Aktor dan hak akses

| Aksi | Owner | Admin | Member |
|---|---|---|---|
| Lihat workspace, board, dokumen | Ya | Ya | Ya |
| Ubah info workspace | Ya | Ya | Tidak |
| Tambah/hapus anggota | Ya (tambah Admin/Member) | Ya (Member saja) | Tidak |
| Ubah peran Admin/Member | Ya | Tidak | Tidak |
| Kelola board dan kolom | Ya | Ya | Tidak |
| Buat/ubah/pindah task, kelola label | Ya | Ya | Ya |
| Hapus task | Semua | Semua | Milik sendiri |
| Komentar (hapus: milik sendiri; Admin/Owner semua) | Ya | Ya | Ya |
| Buat/ubah dokumen | Ya | Ya | Ya |
| Hapus dokumen | Semua | Semua | Milik sendiri |
| Ekspor laporan | Ya | Ya | Ya |
| Hapus workspace | Ya | Tidak | Tidak |

Aturan ini diterapkan di **tiga tempat yang sama**: UI (sembunyikan tombol), `PermissionPolicy` di Service, dan RLS di `schema.sql`.

## 5. User story dan kriteria penerimaan (AC)

Format: **ID** - Sebagai [aktor], saya ingin [aksi]. AC = syarat agar dianggap selesai. FR merujuk Project Knowledge.

### A. Autentikasi dan profil
- **US-A1 Registrasi (FR-01).** AC: form nama, email, password (min 8). Email duplikat menampilkan error jelas. Setelah berhasil, profil dan Workspace Pribadi otomatis ada, lalu pengguna diarahkan ke Dashboard.
- **US-A2 Login (FR-01, 02).** AC: kredensial salah menampilkan error tanpa membocorkan mana yang salah. Halaman dashboard tanpa login dialihkan ke `/login`.
- **US-A3 Logout (FR-02).** AC: sesi berakhir; tombol Back tidak membuka halaman terproteksi.
- **US-A4 Profil dan tema (FR-03, 20).** AC: ubah nama tampilan dan pilih Light/Dark/System. Tema tersimpan ke `theme_preference` dan dipakai saat login berikutnya.

### B. Workspace
- **US-B1 Buat workspace (FR-04).** AC: nama 1-60 karakter; pembuat otomatis Owner; tampil di daftar.
- **US-B2 Ubah/hapus workspace (FR-04).** AC: Owner/Admin ubah nama/deskripsi; hanya Owner hapus, dengan dialog konfirmasi yang meminta mengetik nama workspace.
- **US-B3 Tambah anggota (FR-05).** AC: input email pengguna terdaftar; email tidak ditemukan menampilkan error; sudah anggota menampilkan error; Workspace Pribadi menolak. Anggota baru menerima notifikasi `member_added`.
- **US-B4 Kelola peran (FR-06).** AC: Owner mengubah Admin/Member; Owner tidak bisa dihapus atau diubah; anggota boleh keluar sendiri kecuali Owner.
- **US-B5 Lihat anggota.** AC: daftar anggota dengan nama, email, peran.

### C. Dokumen
- **US-C1 CRUD dokumen (FR-07).** AC: judul 1-120, isi teks biasa maks 50.000 karakter, kategori opsional (maks 40). Tersimpan dengan tombol Simpan dan menampilkan toast berhasil/gagal.
- **US-C2 Cari dokumen (FR-09).** AC: pencarian judul (tidak peka huruf besar), filter kategori, urut terbaru diubah.

### D. Kanban
- **US-D1 Board (FR-10).** AC: Admin/Owner membuat board; otomatis punya kolom To Do, In Progress, Done (Done bertanda `is_done`).
- **US-D2 Kolom (FR-10).** AC: tambah, ubah nama, hapus (ditolak jika masih ada task atau tinggal satu kolom), atur `is_done`.
- **US-D3 Task (FR-11, 13).** AC: judul wajib; deskripsi, prioritas (low/medium/high/urgent, default medium), deadline, assignee (harus anggota), label. Task baru ada di akhir kolom.
- **US-D4 Pindah dan urut (FR-12).** AC: drag-and-drop antar kolom dan dalam kolom; posisi tersimpan dan tetap setelah refresh; jika gagal, kartu kembali ke posisi semula dan muncul toast. Alternatif tanpa drag: dropdown "Status" di dialog task (untuk layar kecil).
- **US-D5 Label (FR-13).** AC: label per workspace (nama unik, warna hex); pasang beberapa label ke task.

### E. Kolaborasi
- **US-E1 Komentar (FR-14).** AC: tampil penulis dan waktu; penulis boleh ubah/hapus miliknya; Admin/Owner boleh hapus semua.
- **US-E2 Activity log (FR-15).** AC: mencatat `task` dibuat/diubah/dipindah/dihapus, komentar, dan anggota ditambah/dihapus/diubah perannya. Log tidak bisa diubah atau dihapus pengguna. Tampil di halaman workspace (terbaru di atas, 50 terakhir).
- **US-E3 Notifikasi (FR-16).** AC: dibuat untuk `task_assigned` (assignee, bukan diri sendiri), `task_commented` (pembuat dan assignee, bukan penulis), `task_moved` (assignee, bukan pelaku), `member_added`. Daftar, penanda belum dibaca, "tandai semua dibaca", badge jumlah belum dibaca di header.

### F. Deadline
- **US-F1 Indikator (FR-17).** AC: "Terlambat" = deadline lewat dan kolom belum `is_done`; "Segera" = deadline dalam 48 jam dan belum selesai. Ditampilkan di kartu task dan Dashboard. Task di kolom `is_done` tidak pernah ditandai.

### G. Cari, filter, analytics
- **US-G1 Cari dan filter task (FR-18).** AC: cari judul; filter kolom/status, label, prioritas, deadline (terlambat/segera/tanpa deadline), assignee; kombinasi filter bekerja bersamaan.
- **US-G2 Analytics (FR-19).** AC: per workspace: total task, selesai, terlambat, persentase selesai (= selesai/total x 100, 0 jika total 0), grafik batang jumlah task per kolom/status, 10 aktivitas terbaru. Dashboard: ringkasan lintas workspace, 5 deadline terdekat milik saya.

### H. Antarmuka
- **US-H1 Tema dan responsif (FR-20, 21).** AC: Light/Dark/System tanpa kedipan; layout nyaman di lebar 360 px sampai desktop; kontras teks memadai.
- **US-H2 Umpan balik.** AC: toast untuk berhasil/gagal; skeleton saat memuat daftar dan board; state kosong yang jelas.

### I. Ekspor laporan
- **US-I1 Ekspor (FR-22).** AC: pada halaman board, tombol Ekspor memilih CSV atau TXT. File berisi ringkasan (nama board, total, selesai, terlambat, persentase) dan daftar task (judul, kolom, prioritas, deadline, assignee, label). CSV memakai UTF-8 BOM dan escape tanda kutip/koma. Kegagalan menghasilkan pesan error, bukan crash.

## 6. Aturan bisnis dan validasi

| Entitas | Aturan |
|---|---|
| Password | min 8 karakter |
| Nama tampilan | 1-60 |
| Workspace | nama 1-60, deskripsi maks 500 |
| Dokumen | judul 1-120, isi maks 50.000, kategori maks 40 |
| Board | nama 1-60, deskripsi maks 500 |
| Kolom | nama 1-40; minimal 1 kolom per board |
| Task | judul 1-120, deskripsi maks 2000, prioritas salah satu dari 4 nilai |
| Label | nama 1-30 unik per workspace; warna `#RRGGBB` |
| Komentar | 1-1000 |
| Posisi | tipe numeric; menyisipkan di antara A dan B memakai (A+B)/2; jika selisih terlalu kecil, nomori ulang kolom itu (1000, 2000, ...) |
| Penghapusan | workspace menghapus semua isinya; board menghapus kolom dan task; task menghapus komentar dan label-nya; anggota dikeluarkan: kontennya tetap, assignee-nya dikosongkan Service |

Validasi dilakukan **tiga kali**: form (UX), zod di Controller, constraint database. Pesan error berbahasa Indonesia.

## 7. Model data

Sumber kebenaran: `schema.sql` (12 tabel, constraint, trigger, RLS; sudah diuji). Ringkasan perilaku penting:
- Trigger membuat profil + Workspace Pribadi saat akun dibuat, Owner otomatis jadi anggota, tiga kolom default pada board baru, dan menolak assignee non-anggota.
- RLS memakai fungsi bantu `is_member`, `is_admin_or_owner`, `workspace_of_*` (security definer) agar tidak rekursif.
- `activity_logs` hanya punya policy select dan insert (append-only); insert hanya dengan `actor_id = auth.uid()`.
- Kolom `profiles.email` sudah tercermin di diagram ERD 1-4 (`docs/diagram/`).

## 8. Arsitektur kode

```
src/
  app/(public)/ (landing)   app/(auth)/login, register
  app/(dashboard)/dashboard, workspaces/[id], boards/[id], documents, notifications, settings
  app/api/**/route.ts            <- Controller
  components/ui | layout | workspace | documents | kanban | analytics
  controllers/                   <- fungsi penghubung Route Handler -> Service (parse, zod, Result)
  services/                      <- WorkspaceService, DocumentService, BoardService, TaskService,
                                    NotificationService, AnalyticsService, ReportService
  domain/entities | enums | policies | factories | value-objects
  repositories/interfaces | supabase
  lib/supabase (server.ts, proxy.ts, session.ts, health.ts; admin.ts menyusul di M2; client.ts belum dibuat)
  proxy.ts                         <- Proxy Next.js 16 (pengganti middleware), memanggil lib/supabase/proxy.ts
tests/ (unit + fakes)
```

### 8.1 Kelas wajib (sesuai diagram)

| Diagram | Kelas | File (usulan) |
|---|---|---|
| Class 1-4 | User, Workspace, WorkspaceMember, Document, Board, BoardColumn, TaskCard, Label, Comment, Notification, ActivityLog | `domain/entities/*.ts` |
| Class 1-2 | enum MemberRole, WorkspaceType, ThemePreference, Priority | `domain/enums/*.ts` |
| Class 5 | `Repository<T>`, `TaskRepository`, `ActivityLogRepository`, `SupabaseBaseRepository<T>` (abstract), `SupabaseTaskRepository`, `SupabaseWorkspaceRepository` | `repositories/**` |
| Class 5 | `SupabaseAdminClient` (Singleton, `getInstance()`) | `lib/supabase/admin.ts` |
| Class 5 | `TaskController`, `TaskService`, `NotificationService` | `controllers/`, `services/` |
| Tambahan M1 | `ProfileRepository`, `AuthRepository` (interface); `SupabaseProfileRepository`, `SupabaseAuthRepository`; `AuthService`, `ProfileService`; `authController.ts` dan `profileController.ts` (fungsi) | `repositories/`, `services/`, `controllers/` |
| Class 6 | `PermissionPolicy` (abstract), `OwnerPolicy`, `AdminPolicy`, `MemberPolicy`, `PolicyFactory.forRole()` | `domain/policies`, `domain/factories` |
| Class 7 | `ReportService`, `ReportData`, `ReportExporter` (interface), `CsvReportExporter`, `TextReportExporter` | `services/`, `lib/exporters/` |

**Aturan OOP:** state entitas `private` + method yang memvalidasi (mis. `TaskCard.changePriority`, `moveToColumn`, `isOverdue(now, isDone)`); Service bergantung pada interface; tidak ada query Supabase di View/Controller/Service; hak akses diputuskan oleh `PermissionPolicy`, bukan `if (role === ...)` yang tersebar.

### 8.2 Format hasil dan error
```ts
type Result<T> = { ok: true; data: T } | { ok: false; error: { code: ErrorCode; message: string } };
type ErrorCode = 'VALIDATION_ERROR'|'UNAUTHENTICATED'|'FORBIDDEN'|'NOT_FOUND'|'CONFLICT'|'INTERNAL';
// HTTP: 400, 401, 403, 404, 409, 500
```
Controller mengubah `Result` menjadi `NextResponse.json`. Service melempar/mengembalikan error domain; tidak pernah membocorkan pesan mentah Supabase.

## 9. Kontrak API (Route Handlers)

Semua endpoint butuh sesi (401 jika tidak ada), kecuali `register`, `login`, `logout` (idempoten: selalu sukses) dan `health`. Respons `login` dan `register` menyertakan `themePreference`. Body JSON.

| Metode | Path | Fungsi |
|---|---|---|
| POST | `/api/auth/register` `{displayName,email,password}` | Registrasi |
| POST | `/api/auth/login` `{email,password}` | Login |
| POST | `/api/auth/logout` | Logout |
| GET, PATCH | `/api/profile` `{displayName?,avatarUrl?,themePreference?}` | Profil saya |
| GET, POST | `/api/workspaces` `{name,description?}` | Daftar / buat |
| GET, PATCH, DELETE | `/api/workspaces/:id` | Detail / ubah / hapus |
| GET, POST | `/api/workspaces/:id/members` `{email,role}` | Anggota / tambah |
| PATCH, DELETE | `/api/workspaces/:id/members/:userId` `{role}` | Ubah peran / keluarkan |
| GET | `/api/workspaces/:id/activity` | Activity log |
| GET | `/api/workspaces/:id/analytics` | Statistik |
| GET | `/api/dashboard` | Ringkasan lintas workspace |
| GET, POST | `/api/workspaces/:id/documents` (`?q=&category=`) | Daftar / buat dokumen |
| GET, PATCH, DELETE | `/api/documents/:id` | Dokumen |
| GET, POST | `/api/workspaces/:id/boards` | Daftar / buat board |
| GET, PATCH, DELETE | `/api/boards/:id` | Board (GET: kolom + task + label) |
| GET | `/api/boards/:id/tasks` (`?q=&column=&label=&priority=&due=&assignee=`) | Task terfilter |
| GET | `/api/boards/:id/report?format=csv|txt` | **Ekspor laporan** (file unduhan) |
| POST | `/api/boards/:id/columns` `{name,isDone?}` | Tambah kolom |
| PATCH, DELETE | `/api/columns/:id` | Ubah / hapus kolom |
| POST | `/api/tasks` `{columnId,title,...}` | Buat task |
| GET, PATCH, DELETE | `/api/tasks/:id` | Task |
| POST | `/api/tasks/:id/move` `{columnId,position}` | Pindah / urut |
| PUT | `/api/tasks/:id/labels` `{labelIds[]}` | Set label task |
| GET, POST | `/api/tasks/:id/comments` | Komentar |
| PATCH, DELETE | `/api/comments/:id` | Komentar |
| GET, POST | `/api/workspaces/:id/labels` | Label |
| PATCH, DELETE | `/api/labels/:id` | Label |
| GET | `/api/notifications` (`?unread=true`) | Notifikasi |
| PATCH | `/api/notifications/:id/read` | Tandai dibaca |
| POST | `/api/notifications/read-all` | Tandai semua |
| GET | `/api/health` | Pemeriksaan infrastruktur (publik, tanpa sesi; bukan fitur aplikasi) |

Respons sukses: `{ "ok": true, "data": ... }`. Respons file ekspor: `Content-Type` `text/csv; charset=utf-8` atau `text/plain`, `Content-Disposition: attachment; filename="laporan-<board>-<tanggal>.csv"`.

## 10. Halaman (UI menunggu referensi desain dari pemilik proyek)

| Rute | Fungsi | Data utama |
|---|---|---|
| `/` | Landing | statis |
| `/register`, `/login` | Auth | form |
| `/dashboard` | Ringkasan, deadline terdekat, progres | `/api/dashboard` |
| `/workspaces` | Daftar dan buat workspace | `/api/workspaces` |
| `/workspaces/[id]` | Info, anggota, peran, activity log, analytics, board, dokumen, label | beberapa endpoint |
| `/boards/[id]` | Kanban + filter + tombol Ekspor + dialog task | `/api/boards/:id` |
| `/documents` (dan `/workspaces/[id]/documents/[docId]`) | Daftar dan editor | `/api/.../documents` |
| `/notifications` | Notifikasi | `/api/notifications` |
| `/settings` | Profil dan tema | `/api/profile` |

Halaman Kalender, About, dan Terima Undangan **tidak dibuat**.

## 11. Non-fungsional

- Keamanan: service role key hanya di server; `.env.local` tidak di-commit; semua tabel ber-RLS; validasi server.
- Performa: daftar dan board memuat < 2 detik pada data demo (sekitar 100 task); drag-and-drop dengan pembaruan optimistik.
- Kegunaan: layar >= 360 px, target sentuh >= 40 px, fokus keyboard terlihat, label pada kontrol, kontras WCAG AA.
- Keandalan: setiap operasi simpan menampilkan berhasil/gagal; tidak ada halaman putih saat error (error boundary).
- Kualitas kode: lint dan type-check bersih; tidak ada `any` tanpa alasan.

## 12. Strategi pengujian

1. **Unit (Vitest, tanpa database):** domain (`TaskCard`, `isOverdue`, validasi), policy (matriks hak akses Bagian 4), `PolicyFactory`, `CsvReportExporter`/`TextReportExporter` (escape, BOM, ringkasan), perhitungan analytics, logika posisi. Service diuji dengan **repository palsu in-memory** (bukti polimorfisme).
2. **Database:** skrip `schema.sql` sudah lolos uji perilaku (RLS dan trigger). Uji ulang dengan 3 akun: Owner, Member, non-anggota.
3. **Manual E2E:** TC01-TC12 (draf ada di dokumen rancangan Bagian 12), dijalankan oleh QA; hasil aktual dicatat.
4. **Definition of Done fitur:** AC terpenuhi, validasi server ada, hak akses diuji, error ditangani, lint/test/build hijau, tampil benar di Light dan Dark serta lebar 360 px dan desktop.

## 13. Milestone (mulai 11 November; UAS 8 Desember; tanggal Pertemuan 15 belum diketahui)

**Target:** semua milestone selesai paling lambat **4 Desember**. 5-7 Desember adalah cadangan untuk perbaikan bug, laporan, dan latihan presentasi. Jangan memakai cadangan untuk fitur baru.

| Milestone | Isi | Selesai bila |
|---|---|---|
| **M0 Setup** (hari 1-2) | Proyek Next.js, dependensi, env, Supabase project + `schema.sql`, GitHub, Vercel terhubung, halaman "Hello" online | URL Vercel hidup, koneksi Supabase terbukti |
| **M1 Auth dan profil** | US-A1..A4, middleware proteksi, tema | Registrasi-login-logout jalan online, tema tersimpan |
| **M2 Workspace** | US-B1..B5, entitas + policy + repository + service + controller | Peran diuji 3 akun, unit test policy hijau |
| **M3 Board dan Task** | US-D1..D3, D5, tampilan board | CRUD board/kolom/task jalan |
| **M4 Drag-and-drop** | US-D4, fungsi posisi + tes | Posisi tersimpan setelah refresh, rollback saat gagal |
| **M5 Kolaborasi dan Deadline** | US-E1..E3, F1 | Komentar, log, notifikasi, indikator benar |
| **M6 Dokumen, Cari, Analytics** | US-C1..C2, G1..G2, Dashboard | Filter gabungan dan statistik benar |
| **M7 Ekspor laporan** | US-I1 + unit test exporter | CSV terbuka benar di Excel; error ditangani |
| **M8 Penyempurnaan** | UI mengikuti referensi, responsif, skeleton, toast, bug, uji penuh, deploy final | Semua TC lulus, dokumen laporan terisi |

**Templat prompt untuk OpenCode (per milestone):**
> Baca `AGENTS.md` dan PRD Bagian 2, 4, 5 (US-xx), 8, 9. Kerjakan milestone Mx saja. Ikuti struktur folder Bagian 8 dan nama kelas di Bagian 8.1. Tulis unit test untuk logika baru. Jangan mengubah `schema.sql` tanpa memberi tahu saya. Setelah selesai: jalankan lint, test, build, lalu ringkas file yang dibuat dan cara mengujinya.

## 14. Setup environment

1. Prasyarat: Node.js LTS terbaru, Git, VSCode, OpenCode CLI.
2. `npx create-next-app@latest syncspace --typescript --tailwind --eslint --app --src-dir --import-alias "@/*"`, lalu `npx shadcn@latest init`.
3. `npm i @supabase/supabase-js @supabase/ssr @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities recharts zod next-themes` dan `npm i -D vitest`.
4. Supabase: buat project, jalankan `schema.sql` di SQL Editor. Auth > Providers > Email: **matikan "Confirm email"**. Auth > URL Configuration: isi Site URL dan Redirect URLs dengan `http://localhost:3000` dan URL Vercel.
5. `.env.local` (jangan di-commit; buat juga `.env.example` tanpa nilai):
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (atau publishable key), `SUPABASE_SERVICE_ROLE_KEY` (atau secret key, **hanya server**).
6. Vercel: import repo, isi tiga variabel yang sama di Project Settings, deploy dari `main`.
7. Script `package.json`: `dev`, `build`, `lint`, `test`.

### 14.1 Catatan setup nyata (hasil M0-M1)

- create-next-app dijalankan dengan opsi TypeScript, Tailwind, ESLint, App Router, src/, --no-agents-md, dan --no-cache-components.
- npm 12 tidak menjalankan skrip instalasi dependensi secara default. npm install --dry-run gagal dengan EALLOWREMOTE, jadi jangan dijadikan bukti.
- vitest@5 menolak @types/node@^20; dipakai @types/node@24.
- Nama variabel env mengikuti PRD: NEXT_PUBLIC_SUPABASE_ANON_KEY berisi kunci publishable dan SUPABASE_SERVICE_ROLE_KEY berisi kunci secret (dokumentasi Supabase memakai nama ..._PUBLISHABLE_KEY).
- Supabase Auth: Confirm email dimatikan; Minimum password length = 8 (terkonfirmasi di dashboard).
- next dev menambahkan blok nextjs-agent-rules ke AGENTS.md (terbukti dari kode di node_modules/next).

## 15. Risiko dan mitigasi

| Risiko | Mitigasi |
|---|---|
| Kode AI tidak dipahami saat ditanya dosen | Tiap milestone: minta OpenCode menjelaskan; baca diagram kelas terkait; latihan menjelaskan 4 prinsip OOP |
| Scope terlalu besar | Potong urutan: grafik > dokumen > notifikasi > label. Jangan potong: auth, workspace, board/task, DnD, hak akses, ekspor |
| RLS salah | Uji dengan 3 akun tiap milestone; jangan melemahkan policy untuk "mengatasi error" |
| Free tier Supabase menjeda project jika lama tidak aktif | Buka project dan aplikasi sehari sebelum demo; cek kebijakan free tier terbaru [VERIFIKASI] |
| Redirect/URL auth salah di production | Daftarkan URL Vercel di Supabase (langkah 14.4) |
| Jadwal ketat | Deploy sejak M0; kerjakan vertikal (fitur utuh per milestone) |

## 16. Hal yang masih terbuka

- Referensi desain UI: akan dicari pemilik proyek sendiri (dibutuhkan sebelum M8; token warna dan tipografi mengikuti referensi). Sebelum itu, M1-M7 memakai tampilan shadcn/ui bawaan yang rapi dan netral.
- Tanggal Pertemuan 15 (UAS sudah pasti 8 Desember 2026).
- Nasib `activity_logs` saat workspace dihapus (saat ini ikut terhapus).

### 16.1 Utang teknis dan butir terbuka dari M1

- Tambahkan Cache-Control: no-store pada semua respons API. Di Vercel, respons API terbukti memakai "public, max-age=0, must-revalidate". Rencana: tugas pertama M2.
- Refresh token di proxy (setAll) mengikuti pola resmi, tetapi perilakunya belum teruji (muncul saat token mendekati kedaluwarsa).
- safeNextPath belum menolak karakter kontrol (tab, baris baru) pada parameter next (dugaan, belum diuji).
- Diagram Class 5 (PlantUML) belum memuat AuthRepository, ProfileRepository, AuthService, dan ProfileService.
- Empat akun uji ada di database yang sama dengan produksi; putuskan pembersihannya sebelum demo.
- signIn memetakan semua error ke pesan "Email atau password salah." (termasuk gangguan server).

# PRD SyncSpace v1.1

**Collaborative Workspace & Kanban Management System** - *One Space. Every Idea. Every Task.*
UAS PBO - Kelompok 1, INF 3 A - Ketua/pengembang: Diandra Enka Nugraha
Dibuat: 8 November 2026, diperbarui 1 Desember 2026 - Status: **M0-M7 terbukti, kode beku di commit `1cf7308`** (1 Desember 2026); fitur M8 masih **Rancangan** sampai ada bukti implementasi
Tenggat: presentasi rencana 10 November 2026 (selesai); **UAS 8 Desember 2026**.

Dokumen ini adalah acuan tunggal untuk membangun aplikasi. Diagram (21 PNG + PlantUML) dan `schema.sql` adalah lampirannya. Jika kode bertentangan dengan dokumen ini, **tanyakan dulu**, jangan diam-diam mengubah.

---

## 0. Cara memakai dokumen ini (untuk OpenCode)

1. Taruh `PRD_SyncSpace.md`, `AGENTS.md`, `schema.sql`, dan folder `diagram/` di repo (`/docs` dan root).
2. Kerjakan **satu milestone per sesi** (Bagian 13). Mulai setiap sesi dengan: "Baca AGENTS.md dan Bagian X PRD, lalu kerjakan milestone Mx."
3. Setelah tiap milestone: jalankan `npm run lint`, `npm test`, `npm run build`, lalu commit.
4. Jangan mengerjakan fitur di luar Bagian 3.1 dan 5. Fitur ditunda ada di Bagian 3.2.

---

## 1. Ringkasan produk

SyncSpace menyatukan dokumen, workspace, dan Kanban dalam satu aplikasi web untuk mahasiswa, kelompok proyek, dan tim kecil. Pengguna membuat workspace, mengelola task di Kanban (drag-and-drop), berkomentar, memantau deadline dan progres, serta mengekspor laporan CSV/TXT.

**Sasaran proyek**
- Aplikasi berjalan online (Vercel) dan dapat didemokan ke dosen.
- OOP diterapkan benar: Encapsulation, Abstraction, Inheritance, Polymorphism, plus Generics dan File Handling.
- Arsitektur MVC + Layered konsisten dengan diagram.
- Seluruh fitur MVP (Bagian 3.1 dan 5) selesai dan lolos pengujian (Bagian 12).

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
| Versi terpasang (per 15 Nov) | Next.js 16.4.6, React 19.3.0, Tailwind 4.3.3, TypeScript 5.9.3, shadcn 4.23.0 (preset radix-mira), `@supabase/ssr` 0.12.7, `@supabase/supabase-js` 2.119.0, zod 4.6.7, next-themes 0.4.6, vitest 5.1.0, dnd-kit (`core` 6.3.1, `sortable` 10.0.0, `utilities`), recharts 3.10.1 (belum dipakai) |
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
| 7 | Sumber kebenaran tema adalah `profiles.theme_preference`; localStorage hanya cache | Tema ikut pengguna lintas perangkat |
| 8 | `avatarUrl`: URL http/https maks 2048 karakter atau `null`; tanpa unggah file | Unggah file ditunda (Bagian 3.2) |
| 9 | Parameter `?next=` hanya menerima jalur internal (`safeNextPath`) | Mencegah open redirect |
| 10 | Nama variabel env tetap seperti Bagian 14 | Konsistensi dengan Vercel |

### 2.3 Perubahan selama implementasi M2 (disetujui pemilik proyek, 13 November 2026)

| # | Perubahan | Alasan |
|---|---|---|
| 1 | Notifikasi `member_added` dan activity log anggota (US-B3, US-E2) **ditunda ke M5**. Di M2 "tambah anggota" hanya menyimpan keanggotaan | `NotificationService` dan `ActivityLogRepository` baru dibuat di M5; skema dan RLS sudah siap |
| 2 | **Workspace Pribadi boleh diubah nama/deskripsinya, tidak boleh dihapus**, dan tidak boleh punya anggota lain. Owner tidak punya tombol "Keluar"; Owner hanya bisa menghapus workspace grup | PRD sebelumnya tidak menyebutnya; pengguna baru harus selalu punya tempat kerja |
| 3 | `docs/sql/002_m2_workspace_hardening.sql` (dijalankan sekali; `schema.sql` tidak diubah): `ws_delete` hanya untuk `type = 'group'`; `ws_insert` hanya `type = 'group'`; trigger `guard_workspace_immutable` (`owner_id` dan `type` tetap); trigger `guard_member_immutable` (`workspace_id` dan `user_id` anggota tetap) Setelah 002: 41 policy, 12 trigger, 18 fungsi di schema `public`. | Menutup celah RLS: Admin bisa mengubah `owner_id`/`type`; Owner bisa memindahkan baris anggota ke workspace lain; API bisa membuat Workspace Pribadi tambahan |
| 4 | Kelas tambahan: `UserDirectory` (interface) + `SupabaseUserDirectory`, `RepositoryError`, `WorkspaceRepository` (interface), `WorkspaceController` (fungsi) | Service tetap bergantung pada interface; pencarian email lewat `SupabaseAdminClient` hanya menjalankan `select id, display_name, email from profiles where email = ?` |
| 5 | `PermissionPolicy` memuat **seluruh** matriks Bagian 4 (workspace, anggota, board, task, komentar, dokumen, ekspor), bukan hanya workspace. UI memakai `PolicyFactory.forRole(myRole)` (domain murni) | Dipakai ulang M3-M7; hak akses sama di UI, Service, dan RLS |
| 6 | Alur data repository -> Service memakai entitas (`Workspace`, `WorkspaceMember`); error database dilempar sebagai `RepositoryError`, Service membungkusnya menjadi `Result` (`INTERNAL`/`CONFLICT` untuk kode 23505) | Konsisten dengan Encapsulation dan agar kegagalan infrastruktur tidak tampil sebagai "data kosong" |
| 7 | `PATCH /api/workspaces/:id`: field yang tidak dikirim tidak diubah; `description` null/kosong mengosongkan deskripsi | Mencegah deskripsi hilang saat hanya mengubah nama |
| 8 | Penambahan anggota dilakukan dua tahap: insert (`select user_id`), lalu baca ulang lewat `findMember` | Terbukti (log `PGRST116`): insert + embed `profiles` dalam satu perintah gagal karena RLS `profiles_select` belum melihat baris anggota baru |
| 9 | Semua respons API memakai `Cache-Control: no-store` | Data per pengguna tidak boleh di-cache |

### 2.4 Perubahan selama implementasi M3 (disetujui pemilik proyek, 13-14 November 2026)

| # | Perubahan | Alasan |
|---|---|---|
| 1 | Deadline task memakai **tanggal + jam** (default 23.59), disimpan `timestamptz`, zona WIB (`+07:00`). Format tampil: "Hari ini, 23.59", "Besok, 23.59", atau "20 Nov 2026, 23.59". Fungsi murni `formatDeadline(iso, now)` diuji Vitest | Keputusan produk pemilik; WIB tidak memiliki DST |
| 2 | Kartu task M3 menampilkan judul, badge prioritas, nama assignee, deadline, dan chip label. Indikator Terlambat/Segera menunggu M5 | Sesuai urutan milestone |
| 3 | Hapus board/kolom/task memakai dialog konfirmasi biasa (bukan mengetik nama) | Keputusan produk pemilik |
| 4 | `docs/sql/003_m3_board_task_hardening.sql` (dijalankan sekali; `schema.sql` tidak diubah): trigger `trg_board_immutable`, `trg_column_immutable`, `trg_task_immutable`, `trg_label_immutable` | Menutup celah RLS: policy update tidak membatasi kolom, sehingga Member dapat mengubah `created_by` task (lalu menghapus task orang lain, melanggar Bagian 4) atau memindahkan baris ke workspace lain |
| 5 | Kelas tambahan: `DomainValidationError`, `BoardRepository`, `BoardColumnRepository`, `LabelRepository` (interface) dan implementasi Supabase-nya, `BoardService`, `TaskService`, `boardController.ts`, `taskController.ts`, `labelController.ts`. Label dikelola oleh `TaskService` (tanpa kelas `LabelService`) | `TaskRepository` sudah ada di diagram; label tidak menambah abstraksi di luar diagram |
| 6 | `PermissionPolicy.canManageLabels()` ditambahkan (Owner, Admin, Member: ya) | Matriks Bagian 4 baris "kelola label" |
| 7 | `GET /api/boards/:id` memakai kueri datar (boards, board_columns, tasks dengan embed `task_labels(label_id)`, nama assignee, labels workspace). Tidak ada embed `profiles` dari `tasks` | `tasks` punya dua FK ke `profiles` (`assignee_id`, `created_by`) sehingga embed ambigu; pelajaran M2 tentang embed + RLS |
| 8 | Sumber daya board, kolom, task, dan label yang tidak terlihat oleh pengguna (bukan anggota) dibalas `NOT_FOUND` (404), bukan `FORBIDDEN` | Tidak membocorkan keberadaan data; sejalan dengan RLS |
| 9 | Hapus kolom ditolak `CONFLICT` jika masih berisi task atau tinggal satu kolom (di Service). Ada celah balapan kecil antara cek dan hapus | FK `tasks.column_id` berantai; keterbatasan tercatat di laporan Bab 5.2 |
| 10 | Saat anggota keluar atau dikeluarkan, `TaskRepository.clearAssigneeInWorkspace` mengosongkan assignee task-nya **sebelum** baris `workspace_members` dihapus (kedua jalur). Jika gagal, penghapusan dibatalkan (`INTERNAL`) | Setelah dihapus, pengguna itu tidak punya hak update lagi; trigger `guard_task_assignee` menolak update task yang assignee-nya bukan anggota |
| 11 | `PUT /api/tasks/:id/labels` non-atomik: insert label baru dulu, lalu hapus yang dilepas | Tanpa RPC SQL baru agar tidak memperbesar permukaan skema |
| 12 | Pemindahan kolom di M3 lewat `PATCH /api/tasks/:id` dengan `columnId` (posisi di akhir kolom, `positionAtEnd`). Posisi presisi dan drag-and-drop dikerjakan di M4 | Sesuai cakupan milestone |
| 13 | `created_by` board, task, dan label diambil dari sesi, bukan body request | Mencegah pemalsuan pembuat |

### 2.5 Perubahan selama implementasi M4 (disetujui pemilik proyek, 14-15 November 2026)

| # | Perubahan | Alasan |
|---|---|---|
| 1 | Kontrak pindah task di Bagian 9 diganti dari `{ columnId, position }` menjadi `POST /api/tasks/:id/move { columnId, index }`. `index` = indeks tujuan di kolom tujuan pada daftar TANPA task yang dipindah, urut posisi naik (0..10000, bilangan bulat). Klien tidak mengirim angka posisi | Klien tidak perlu tahu posisi numerik; server satu-satunya penentu urutan |
| 2 | Server menghitung posisi lewat fungsi murni `computePlacement`: kolom kosong 1000; paling atas posisi pertama / 2; paling bawah terakhir + 1000; di tengah (A+B)/2. Bila selisih tetangga < 0.001, seluruh kolom dinomori ulang 1000, 2000, ... (`renumberPositions`) | Bagian 6 (numeric); mencegah presisi habis |
| 3 | Index melebihi jumlah task di kolom tujuan dijepit ke ujung bawah (respons 200), bukan ditolak | Perilaku terukur 15 Nov; aman |
| 4 | Pindah ke kolom dan index yang sama bersifat idempoten (200, tanpa perubahan data) | Menghindari penulisan sia-sia |
| 5 | Kolom tujuan harus milik board yang sama dengan task (lebih ketat daripada satu workspace); selain itu ditolak. Resource yang tidak terlihat pengguna dibalas 404 | Sejalan dengan perubahan 2.4 butir 8 |
| 6 | `PATCH /api/tasks/:id` dengan `columnId` (M3) tetap ada untuk dropdown Status (posisi di akhir kolom) | Alternatif tanpa drag untuk layar kecil |
| 7 | Logika urutan klien (`applyMove`, `resolveDropIndex`, `isBelowMidpoint`) berupa fungsi murni di `lib/utils/kanban.ts`, memakai `computePlacement` dan `renumberPositions` yang sama dengan server, dan diuji Vitest | State lokal selalu sama dengan hasil server; terpisah dari dnd-kit |
| 8 | UI: dnd-kit (PointerSensor jarak 8 px, TouchSensor tunda 200 ms, KeyboardSensor), pembaruan optimistik, rollback dan toast "Gagal memindahkan task. Posisi dikembalikan." bila gagal, satu move sekaligus (`useRef`), pengumuman pembaca layar berbahasa Indonesia | Bagian US-D4 |

### 2.6 Penyesuaian dokumen rancangan (arahan dosen, 17 November 2026)

| # | Perubahan | Alasan |
|---|---|---|
| 1 | Diagram Class 1-7 diganti satu Class Diagram utuh berisi kelas inti (±18-20), dibuat dari kode nyata setelah M5-M7 | Permintaan dosen; kode dibedah per kelas |
| 2 | ERD 1-4 diganti satu ERD utuh (12 tabel, sesuai `schema.sql`) | Permintaan dosen |
| 3 | Use case dan activity menjadi lampiran/1 slide ringkas | Bukan fokus penilaian |
| 4 | Perapian kode kecil: komentar di kelas inti dan `SupabaseAuthRepository`, tanpa perubahan perilaku | Memudahkan pembedahan kode |
| 5 | Urutan milestone M5 → M7 → M6; M6 tetap penuh dengan pemotongan sesuai Bagian 15 bila perlu | M7 wajib (File Handling); M6 paling aman dikurangi |

### 2.7 Perubahan selama implementasi M5 (disetujui pemilik proyek, 18-19 November 2026)

| # | Perubahan | Alasan |
|---|---|---|
| 1 | Ambang "Segera" = deadline dalam 48 jam dan kolom belum `is_done`; "Terlambat" = deadline lewat dan kolom belum `is_done`. Fungsi murni `getDeadlineStatus(dueDate, now, isDone)` di `lib/utils/deadline.ts` mengembalikan `none`, `soon`, atau `overdue`. Task di kolom `is_done` tidak pernah ditandai | US-F1; fungsi murni dapat diuji Vitest tanpa database |
| 2 | Pencatatan activity dan pengiriman notifikasi **tidak pernah menggagalkan aksi utama**: `ActivityService.record` dan semua `NotificationService.notify*` tidak melempar galat, kegagalan hanya dicatat ke console | Aksi pengguna (komentar, pindah task, tambah anggota) lebih penting daripada log; log dan notifikasi bersifat pendukung |
| 3 | `docs/sql/004_m5_kolaborasi_hardening.sql` (dijalankan sekali; `schema.sql` tidak diubah). Setelah 004: **41 policy, 18 trigger, 24 fungsi** di schema `public` (policy tetap, trigger +2, fungsi +2 dari 41/16/22). Perbandingan hitungan terbukti dari kueri `pg_policies`, `pg_trigger` non-internal, dan `pg_proc` | Menutup celah RLS pada tabel kolaborasi; SQL tambahan selalu lewat berkas bernomor |
| 4 | Notifikasi dimasukkan **satu per penerima** (`Promise.allSettled`), bukan batch. Insert notifikasi tanpa `.select()` | Satu baris yang ditolak RLS membatalkan seluruh batch; `nt_select` hanya untuk penerima, sedangkan pelaku menulis untuk orang lain |
| 5 | Log `member_removed` untuk jalur keluar sendiri ditulis **sebelum** baris `workspace_members` dihapus | `al_insert` mensyaratkan pelaku masih anggota; akibatnya log bisa tercatat walau penghapusan lalu gagal (keterbatasan, lihat 16.5) |
| 6 | Nama penulis komentar dan pelaku activity diambil lewat `ProfileRepository.listDisplayNames` (kueri datar), tanpa embed `profiles`. Jika gagal, nama fallback "Pengguna" dan daftar tetap tampil | Pelajaran M2 dan M3 tentang embed + RLS |
| 7 | `ActivityLogRepository` tidak memperluas `Repository<T>`; hanya `add` dan `listByWorkspace`. Entitas `ActivityLog` tanpa method pengubah. Append-only ditegakkan di tiga lapis: entitas, interface, dan RLS (tanpa policy update/delete). Terbukti: `update=0 delete=0` oleh Owner di database nyata | PRD Bagian 7 |
| 8 | `PermissionPolicy.canEditComment(isAuthor)` dan `canDeleteComment(isAuthor)` ditambahkan. Ubah komentar: hanya penulis (semua peran). Hapus komentar: penulis, atau Owner/Admin untuk semua | Matriks Bagian 4 |
| 9 | Respons task memuat `boardId` (`TaskDetail.boardId`) | Disiapkan untuk tautan notifikasi di M8 |
| 10 | Notifikasi `task_*` **belum punya tautan** ke board karena `/api/notifications` tidak memuat `boardId`; hanya `member_added` yang tertaut ke workspace | Tautan butuh perubahan backend; ditunda ke M8 |
| 11 | Badge notifikasi di header diperbarui lewat event browser `notifications:changed` (konstanta di `lib/utils/notificationEvents.ts`), dipancarkan setelah tandai dibaca berhasil | Header dan halaman notifikasi tidak berbagi state; pola Observer |
| 12 | Hapus komentar memakai `window.confirm` (dialog konfirmasi biasa) | Konsisten dengan keputusan 2.4 butir 3; gaya diseragamkan di M8 |
| 13 | Kelas tambahan: entitas `Comment`, `Notification`, `ActivityLog`; enum `ActivityAction`, `NotificationType`; interface `CommentRepository`, `NotificationRepository`, `ActivityLogRepository` dan implementasi `SupabaseCommentRepository`, `SupabaseNotificationRepository`, `SupabaseActivityLogRepository`; `CommentService`, `NotificationService`, `ActivityService`; `commentController.ts`, `notificationController.ts`, `activityController.ts` (fungsi) | Bagian 8.1 |
| 14 | `TaskService` menerima `ActivityService` dan `NotificationService` lewat constructor; `WorkspaceService` juga. Log `created/updated/moved/deleted` dan notifikasi `task_assigned/task_moved` dicatat setelah aksi utama sukses. `moved` hanya bila kolom benar-benar berubah (urutan dalam kolom tidak dicatat). `updated` hanya bila ada field berubah | Menghindari log berisik |
| 15 | Warna badge "Terlambat" dan "Segera" diperbaiki agar lolos WCAG AA di Light dan Dark (teks 10 px): terukur Terlambat 6,96 dan Segera 6,32 di Light, Terlambat 5,42 dan Segera 9,35 di Dark | Bagian 11 (kontras WCAG AA); sebelum perbaikan Light 3,97 dan 4,48 |
| 16 | Commit `2d23a35` tidak sengaja menimpa `docs/PRD_SyncSpace.md` dengan teks tambalan (76 baris). PRD penuh dipulihkan di commit `e243d9b` | Pelajaran: tambalan tidak boleh disimpan dengan nama PRD |

M5 mencakup tugas tertunda dari M2 (butir 2.3 nomor 1): activity `member_added`, `member_removed`, `role_changed` dan notifikasi `member_added` kini dibuat di `WorkspaceService`.

### 2.8 Perubahan selama implementasi M7 (disetujui pemilik proyek, 20-21 November 2026)

| # | Perubahan | Alasan |
|---|---|---|
| 1 | Ekspor laporan memakai pola Strategy: interface `ReportExporter` (`contentType`, `fileExtension`, `export(data): string`) dengan dua implementasi `CsvReportExporter` dan `TextReportExporter`. Exporter murni (tanpa I/O, tanpa akses database). `ReportService` memilih exporter lewat satu registry `EXPORTERS: Record<ReportFormat, ReportExporter>`, tanpa `if/switch` yang tersebar | Polimorfisme (PRD Bagian 8.1, Class 7); mudah diuji tanpa database |
| 2 | `ReportData` berupa interface data murni (`summary`: nama board, waktu dibuat, total, selesai, terlambat, persentase; `rows`: judul, kolom, prioritas, deadline, assignee, label). Nilai kosong ditulis `""`; pemformatan tanggal dilakukan Service | Exporter tidak perlu tahu sumber data |
| 3 | `ReportService` menerima lima interface repository lewat constructor (`WorkspaceRepository`, `BoardRepository`, `BoardColumnRepository`, `TaskRepository`, `LabelRepository`). Tidak ada method repository, entitas, atau fake baru. Tidak ada perubahan database | Dependency Injection; memakai kontrak yang sudah ada |
| 4 | Hak akses lewat `PolicyFactory.forRole(role).canExportReport()` (semua peran anggota: ya). Board tidak ada atau pengguna bukan anggota dibalas `NOT_FOUND` (404), bukan 403 | Matriks Bagian 4; tidak membocorkan keberadaan board (sejalan 2.4 butir 8) |
| 5 | Kontrak `GET /api/boards/:id/report?format=csv\|txt`: parameter `format` **wajib eksplisit**; kosong atau selain `csv`/`txt` dibalas 400 `VALIDATION_ERROR` ("Format harus csv atau txt."). Urutan pemeriksaan: sesi (401), UUID (400), format (400), Service. Sukses = file mentah dengan `Content-Type`, `Content-Disposition: attachment`, dan `Cache-Control: no-store`; galat = JSON standar Bagian 8.2 | Tidak ada format default yang tersembunyi; data per pengguna tidak boleh di-cache |
| 6 | CSV: UTF-8 BOM, **baris pertama `sep=,`**, pemisah baris CRLF, kutip digandakan, sel berisi koma/kutip/baris baru dibungkus kutip. Sel teks berawalan `=`, `+`, `-`, `@`, tab, atau CR diberi awalan `'` (anti CSV injection). Angka ditulis apa adanya | Terukur 21 November di Excel nyata (Windows, region Indonesia): tanpa `sep=,` seluruh isi menumpuk di kolom A karena pemisah daftar Windows adalah `;`; dengan `sep=,` kolom rapi |
| 7 | **Konsekuensi `sep=,` (terukur):** Excel membaca file ber-`sep=` sebagai ANSI sehingga karakter non-ASCII (mis. `é`) tampil rusak saat file diklik dua kali. Diputuskan tetap memakai `sep=,` karena teks Indonesia hampir seluruhnya ASCII dan kolom yang menumpuk terlihat pada setiap file. Solusi pengguna: impor lewat Data > From Text/CSV dengan UTF-8. TXT tidak terpengaruh | Keputusan produk pemilik (opsi A) |
| 8 | Waktu di file ditulis absolut WIB: `YYYY-MM-DD HH:mm WIB` (kolom Dibuat dan Deadline), bukan "Hari ini/Besok" | File dibaca di hari lain; WIB tanpa DST (sejalan 2.4 butir 1) |
| 9 | Nama file `laporan-<slug>-<yyyy-mm-dd WIB>.<ext>`. Slug hanya `a-z`, `0-9`, `-` (huruf lain dibuang; kosong menjadi `board`) | Header `Content-Disposition` aman dari karakter berbahaya |
| 10 | Hitungan: selesai = task di kolom `is_done`; terlambat = `getDeadlineStatus(dueDate, now, isDone) === 'overdue'` (task di kolom Done tidak pernah terlambat); persentase = selesai/total x 100 dibulatkan ke bilangan bulat, 0 jika total 0. Urutan baris: kolom menurut posisi, lalu task menurut posisi | US-I1; konsisten dengan US-F1 (2.7 butir 1) |
| 11 | UI: komponen `ExportReportButton` menampilkan dua tombol "CSV" dan "TXT" (tinggi 40 px) di header board, terlihat oleh semua peran. Unduhan lewat `fetch` + `Blob` + anchor sementara; nama berkas dari `Content-Disposition` lewat fungsi murni `parseContentDispositionFilename` (hanya `filename=`, bukan `filename*=`; menolak nilai berisi `/` atau `\`; cadangan `laporan.csv`/`laporan.txt`). Selama mengunduh: kedua tombol nonaktif dan tombol aktif bertulis "Mengunduh..."; klik ganda dicegah dengan `useRef`. Respons non-2xx tidak pernah diunduh; galat hanya pesan tetap Indonesia (401 "Sesi Anda berakhir. Silakan login ulang.", 404 "Board tidak ditemukan.", lainnya "Gagal mengunduh laporan. Silakan coba lagi."), pesan mentah server tidak ditampilkan | US-I1, US-H2; keamanan pesan galat (AGENTS.md) |
| 12 | Pemasangan di `BoardClient.tsx` minimal (satu impor + satu elemen, di luar kondisional peran). Tidak ada perubahan pada logika drag-and-drop | Berkas klien besar dengan logika state; risiko regresi M4 |
| 13 | Tidak ada perubahan database dan `docs/sql/` tidak bertambah. Setelah M7 tetap 41 policy, 18 trigger, 24 fungsi | M7 hanya membaca data lewat repository yang sudah ada |

**Berkas M7:** `src/lib/exporters/{ReportData,ReportExporter,CsvReportExporter,TextReportExporter}.ts`, `src/services/ReportService.ts`, `src/controllers/reportController.ts`, `src/app/api/boards/[id]/report/route.ts`, `src/components/kanban/ExportReportButton.tsx`, `src/lib/utils/downloadFilename.ts`; test di `tests/unit/exporters/`, `tests/unit/services/ReportService.test.ts`, `tests/unit/controllers/reportController.test.ts`, `tests/unit/utils/downloadFilename.test.ts`. Total test 500 di 29 berkas (sebelum M7: 470 di 25).

**Bukti M7 (21 November 2026):** lint, test, build hijau (keluaran pemilik). Database nyata lewat sesi Playwright: Owner, Admin, Member = 200 untuk CSV dan TXT; non-anggota = 404 (pesan sama dengan board yang tidak ada); tanpa sesi = 401; format salah dan kosong = 400; ID bukan UUID = 400; `Content-Type`, `Content-Disposition`, `Cache-Control: no-store`, BOM `EF BB BF`, CRLF, escape kutip/koma/baris baru, awalan `'`, hitungan (total 5, selesai 1, terlambat 1, 20%), assignee dan label terisi benar. UI (Playwright lokal): unduhan CSV dan TXT nyata, nama berkas dari header, toast sukses, status memuat dan penjaga klik ganda (satu request), galat 500/401/404 dan jaringan putus hanya pesan tetap (tanpa unduhan, pesan mentah tidak bocor), tidak ada scroll horizontal di 360 px, kontras AA (Dark: tombol 17,56 dan label 7,66; Light: tombol 19,8 dan label 4,74). Excel nyata: kolom rapi dengan `sep=,`; `é` rusak (butir 7). Produksi (push `dc5ffa9`): deploy ditandai rute berubah dari 404 menjadi 401; tanpa cookie 401 + `no-store`; Member melihat tombol dan mengunduh CSV dan TXT nyata di domain produksi.

### 2.9 Perubahan selama implementasi M6 (disetujui pemilik proyek, 22-27 November 2026)

M6 dikerjakan dalam tiga fase (A Dokumen, B Cari/filter task, C Analytics dan Dashboard), masing-masing backend lalu UI, dengan satu push untuk seluruh milestone. Tidak ada fitur yang dipotong (grafik tetap dibuat).

**Fase A: Dokumen (US-C1, US-C2)**

| # | Perubahan | Alasan |
|---|---|---|
| 1 | `docs/sql/005_m6_dokumen_hardening.sql` (dijalankan sekali; `schema.sql` tidak diubah): fungsi `guard_document_immutable` dan trigger `trg_document_immutable` (before update pada `documents`) yang menolak perubahan `workspace_id` dan `created_by`. Setelah 005: 41 policy, 19 trigger, 25 fungsi di schema `public` (terbukti dari satu kueri gabungan) | Policy `doc_update` tidak membatasi kolom. Terbukti di database nyata: sebelum 005 Member dapat mengubah `created_by` dokumen Owner menjadi dirinya (lalu menghapusnya lewat `doc_delete`, melanggar Bagian 4); sesudah 005 ditolak dengan pesan "created_by dokumen tidak dapat diubah". Pemindahan `workspace_id` ke workspace acak sudah ditolak RLS sejak awal; trigger menutup juga pemindahan ke workspace lain yang diikuti pengguna |
| 2 | Kelas tambahan: entitas `Document` (`DocumentRecord`, `documentFromRecord`); interface `DocumentRepository` (extends `Repository<Document>`; tipe `DocumentSummary`, `DocumentCreateInput`, `DocumentListFilters`); `SupabaseDocumentRepository` (turunan `SupabaseBaseRepository<Document>`); `DocumentService`; `documentController.ts` (fungsi); validasi zod `lib/validations/document.ts` | PRD 8.1 hanya menyebut `Document` dan `DocumentService`; `DocumentRepository` adalah usulan yang disetujui (pola sama dengan repository lain) |
| 3 | Daftar `GET /api/workspaces/:id/documents` (`?q=&category=`) mengembalikan ringkasan TANPA `content` (id, workspaceId, createdBy, createdByName, title, category, createdAt, updatedAt) urut `updated_at` menurun; detail `GET /api/documents/:id` memuat `content`. Nama pembuat lewat `ProfileRepository.listDisplayNames` (kueri datar; gagal menjadi "Pengguna") | Daftar ringan; pelajaran M2 dan M3 tentang embed `profiles` dan RLS |
| 4 | Pencarian judul memakai `.ilike` dengan fungsi murni `escapeLikePattern` (escape `\`, `%`, `_`); DILARANG memakai `.or()` dengan teks pengguna. Filter kategori memakai `.eq` (peka huruf besar/kecil). `q` maks 100, `category` maks 40; parameter kosong berarti tanpa filter | Teks pengguna dicari sebagai teks biasa. Terbukti di PostgREST nyata: `100%` hanya cocok judul berisi `%`; `M6_` tidak menjadi wildcard |
| 5 | Validasi: judul di-trim 1-120; isi maks 50.000; kategori di-trim, kosong menjadi `null`, maks 40 (entitas dan zod). Method `changeTitle`, `changeContent`, `changeCategory` memakai `DomainValidationError`; `workspaceId` dan `createdBy` tidak punya method pengubah | Sejalan trigger 005. Keterbatasan: JavaScript menghitung emoji 2 unit sedangkan PostgreSQL 1, jadi batas aplikasi sedikit lebih ketat dari database |
| 6 | Hak akses lewat `PermissionPolicy` yang sudah ada: `canWriteDocument()` (semua peran) dan `canDeleteDocument(isOwnContent)` (Owner/Admin semua, Member miliknya). `list` dan `create` mencari peran workspace lebih dulu; `get`, `update`, `delete` memakai `findById` lalu peran di workspace milik DOKUMEN itu. Non-anggota dan dokumen tidak ada dibalas `NOT_FOUND` (404) dengan pesan identik ("Workspace tidak ditemukan." untuk daftar/buat; "Dokumen tidak ditemukan." untuk lainnya). Hapus: policy dicek SEBELUM `repository.delete`; bila 0 baris terhapus (balapan) dibalas `NOT_FOUND` | RLS menyembunyikan pelanggaran sebagai hasil kosong, bukan galat, jadi keputusan izin tidak boleh bergantung padanya; pesan seragam tidak membocorkan keberadaan data (sejalan 2.4 butir 8) |
| 7 | `PATCH /api/documents/:id` parsial (field yang tidak dikirim tidak berubah; `category: null` mengosongkan). `created_by` selalu dari sesi; field asing di body (mis. `createdBy`) diabaikan zod. Respons sukses buat memakai HTTP 200 mengikuti controller yang ada | Mencegah pemalsuan pembuat; terbukti: `createdBy` tetap Owner meski body memuat `createdBy` dan `created_by` |
| 8 | Activity log dan notifikasi untuk dokumen TIDAK dibuat | Di luar US-E2 dan US-E3 |
| 9 | Rute halaman: `/workspaces/[id]/documents` (daftar) dan `/workspaces/[id]/documents/[docId]` (editor). `/documents` lintas workspace TIDAK dibuat. Pintu masuk: tombol "Dokumen" di header `/workspaces/[id]` (`WorkspaceDetailClient.tsx` +3 baris, di luar kondisional peran) | Kontrak API daftar dokumen per workspace; perubahan berkas klien besar sekecil mungkin |
| 10 | UI daftar (`DocumentList`): cari judul dengan debounce 300 ms, filter kategori (opsi dimuat sekali tanpa filter agar tidak menyusut), skeleton, dua state kosong dibedakan, dialog "Dokumen Baru", guard respons basi (`AbortController`). UI editor (`DocumentEditor`): teks biasa, simpan hanya field yang berubah (`getDocumentChanges`), penanda "Belum disimpan", tanpa autosave, klik ganda dicegah `useRef`, hapus lewat Dialog shadcn dan tombolnya hanya muncul bila `PolicyFactory.forRole(myRole).canDeleteDocument(...)`; dokumen yang `workspaceId`-nya tidak sama dengan URL diperlakukan sebagai "Dokumen tidak ditemukan." (peran workspace lain tidak dipakai). Pesan galat tetap Indonesia lewat `documentErrorMessage` | US-C1, US-C2, US-H2; server tetap penentu akhir hak akses |

**Fase B: Cari dan filter task (US-G1)**

| # | Perubahan | Alasan |
|---|---|---|
| 11 | Fungsi murni generik `filterTasks<T extends FilterableTask>(tasks, filter, doneColumnIds, now): T[]` di `lib/utils/taskFilter.ts` (tanpa impor server; dipakai server dan klien). Semua kriteria digabung AND: `q` (judul, trim, tidak peka huruf besar/kecil), `column`, `label`, `priority`, `due`, `assignee`. `due=overdue` dan `due=soon` lewat `getDeadlineStatus` (task di kolom `is_done` tidak pernah cocok); `due=none` berarti `dueDate === null` (BUKAN status `none`, yang juga dikembalikan untuk deadline jauh); `assignee` berupa UUID atau kata `unassigned`. Hasil array baru, urutan dipertahankan, masukan tidak dimutasi | Satu logika untuk server dan UI sehingga hasilnya selalu sama; tipe generik menjaga objek asli (termasuk `assignee`) tetap utuh |
| 12 | `GET /api/boards/:id/tasks` (`?q=&column=&label=&priority=&due=&assignee=`; `due` bernilai `overdue`, `soon`, atau `none`). `BoardService.listTasks(userId, boardId, filter, now)` (+70 baris pada `BoardService.ts`) memakai ulang jalur `get()` tanpa kueri atau method repository baru. Balikan `BoardTaskItem` (13 field, identik dengan task pada `GET /api/boards/:id`, terbukti nilainya sama), urut kolom menurut posisi lalu task menurut posisi. Hanya kode `NOT_FOUND` dari `get()` yang dibalas "Board tidak ditemukan." (board tidak ada dan non-anggota); `INTERNAL` diteruskan apa adanya. Validasi zod `taskFilterQuerySchema` (`q` maks 100; `column`, `label`, `assignee` UUID atau `unassigned`; `priority` dan `due` enum); parameter kosong atau null berarti tanpa filter, parameter tak dikenal diabaikan, nilai tidak valid 400. Urutan: sesi 401, UUID 400, query 400, Service. Controller `taskFilterController.ts` | Hak akses sama dengan melihat board (semua anggota); tidak menambah permukaan repository atau database |
| 13 | UI filter di board: komponen `TaskFilterBar` (presentasional), fungsi murni `taskFilterUi.ts` (`countActiveFilters`, `isTaskFilterActive`, `EMPTY_TASK_FILTER`, pembentuk opsi). Filter berjalan di KLIEN dengan `filterTasks` yang sama; tampilan tersaring DITURUNKAN (`useMemo`) dari state sumber di `BoardClient.tsx` dan tidak pernah memutasinya, sehingga pembaruan optimistik dan rollback M4 tetap bekerja. Tampil "X dari Y task", tombol Reset, state kosong dengan tombol Reset, dan di layar kecil filter dilipat lewat tombol "Filter" (`aria-expanded`) dengan badge jumlah filter aktif. Filter hanya di state komponen (tanpa URL atau localStorage); tombol Ekspor tidak terpengaruh filter. `BoardClient.tsx` +63/-1 baris | US-G1, US-H1, US-H2; berkas klien besar diubah sekecil mungkin |
| 14 | Selama filter aktif drag-and-drop DINONAKTIFKAN (mouse, sentuh, keyboard) lewat `useSortable({ disabled })`: prop `dragDisabled` ditambahkan ke `KanbanColumn` (+3 baris) dan `SortableTaskCard` (+3/-1); `sensors` pada `DndContext` selalu konstan. Teks petunjuk "Urutan tidak dapat diubah saat filter aktif. Reset filter untuk memindahkan task." tampil. Klik kartu tetap membuka dialog | Indeks posisi M4 dihitung terhadap isi kolom penuh, jadi drag pada tampilan tersaring bisa menaruh task di posisi yang salah. Percobaan awal `sensors={hasActiveFilter ? [] : sensors}` menimbulkan error React "The final argument passed to useEffect changed size between renders" (dnd-kit memakai array sensor sebagai dependency); ditemukan lewat console Playwright dan diperbaiki |

**Fase C: Analytics dan Dashboard (US-G2, US-F1)**

| # | Perubahan | Alasan |
|---|---|---|
| 15 | Fungsi murni `lib/utils/analytics.ts`: `computeTaskStats` (total, done, overdue, percentDone; aturan SAMA dengan `ReportService`: task di kolom `is_done` tidak pernah terlambat, persentase dibulatkan, 0 bila total 0), `countTasksByColumnName` (kunci nama kolom di-trim dan huruf kecil, digabung lintas board, nama tampilan kemunculan pertama, kolom tanpa task tetap muncul dengan 0), `pickUpcomingDeadlines` (hanya task milik pengguna, bukan di kolom `is_done`, `dueDate` tidak null, urut naik sehingga yang terlambat di atas, maksimal 5) | Dapat diuji tanpa database; konsisten dengan US-F1 dan 2.8 butir 10 |
| 16 | `AnalyticsService` (constructor menerima `WorkspaceRepository`, `BoardRepository`, `BoardColumnRepository`, `TaskRepository`, dan `ActivityService`; Dependency Injection) dengan `workspaceAnalytics(userId, workspaceId, now)` dan `dashboard(userId, now)`. Hanya memakai method repository yang sudah ada; TIDAK ada method `PermissionPolicy` baru (semua anggota boleh melihat; cukup keanggotaan lewat `findMember`). Non-anggota dan workspace tidak ada dibalas `NOT_FOUND` "Workspace tidak ditemukan." (identik). Kegagalan `ActivityService.list` tidak menggagalkan analytics (`recentActivity` menjadi `[]`); kegagalan repository lain menjadi `INTERNAL` dengan pesan tetap. Controller `analyticsController.ts` (`getWorkspaceAnalytics`, `getDashboard`) | PRD Bagian 8.1; izin lihat analytics sama dengan izin lihat workspace |
| 17 | `GET /api/workspaces/:id/analytics` mengembalikan `workspaceId`, `summary` (total, done, overdue, percentDone), `tasksByColumn` (`name`, `count`), dan `recentActivity` (maks 10). `GET /api/dashboard` mengembalikan `summary` (juga `workspaceCount`) lintas SEMUA workspace tempat pengguna menjadi anggota (termasuk Workspace Pribadi) dan `upcomingDeadlines` (maks 5: `taskId`, `title`, `dueDate`, `status`, `boardId`, `boardName`, `workspaceId`, `workspaceName`) hanya untuk task yang ditugaskan kepada pengguna | US-G2. Ringkasan dashboard menghitung semua task di workspace pengguna; hanya deadline terdekat yang difilter ke pemilik |
| 18 | UI: `StatSummaryCards` (kartu total, selesai, terlambat, persentase dengan bilah progres `role="progressbar"`), `WorkspaceAnalyticsPanel` (di `/workspaces/[id]`, +4 baris pada `WorkspaceDetailClient.tsx`, di luar kondisional peran), `DashboardOverview` (di `/dashboard`, +4 baris pada `dashboard/page.tsx`; isi halaman lama tidak berubah) dengan 5 deadline terdekat berupa tautan ke `/boards/:id` dan badge Terlambat/Segera bergaya `TaskCard`, serta fungsi murni `lib/utils/analyticsUi.ts`. Setiap komponen memuat data dengan `AbortController`, skeleton, state galat dengan "Coba lagi", dan 404 | US-G2, US-F1, US-H2 |
| 19 | Grafik batang jumlah task per kolom (`TasksByColumnChart`, recharts 3.10.1) berupa komponen TERPISAH dan opsional: tinggi eksplisit `h-64` dan `min-w-0`, tanpa animasi, `allowDecimals={false}`, warna lewat token tema (`--chart-2`, `--border`, `--muted-foreground`), `role="img"` dengan `aria-label`, dan data yang sama SELALU tersedia sebagai daftar teks "Jumlah task per kolom" | Aturan pemotongan PRD Bagian 15 (grafik dipotong lebih dulu); daftar teks menjaga aksesibilitas |
| 20 | "10 aktivitas terbaru" (US-G2) dipenuhi oleh `ActivityFeed` yang sudah ada di halaman workspace (50 aktivitas terbaru); panel analytics tidak mengulangnya. API tetap mengembalikan `recentActivity` (maks 10) yang belum dipakai UI (keputusan pemilik, 27 November 2026) | Isi yang sama tidak perlu tampil dua kali di satu halaman; kebutuhan pengguna terpenuhi |

**Berkas M6:** `docs/sql/005_m6_dokumen_hardening.sql`; `src/domain/entities/Document.ts`; `src/repositories/interfaces/DocumentRepository.ts`; `src/repositories/supabase/SupabaseDocumentRepository.ts`; `src/services/{DocumentService,AnalyticsService}.ts` dan `BoardService.listTasks`; `src/controllers/{documentController,taskFilterController,analyticsController}.ts`; `src/lib/validations/{document,taskFilter}.ts`; `src/lib/utils/{document,taskFilter,taskFilterUi,analytics,analyticsUi}.ts`; rute `src/app/api/workspaces/[id]/documents`, `src/app/api/documents/[id]`, `src/app/api/boards/[id]/tasks`, `src/app/api/workspaces/[id]/analytics`, `src/app/api/dashboard`; halaman `src/app/(dashboard)/workspaces/[id]/documents/` (daftar dan `[docId]`); komponen `src/components/documents/{DocumentList,DocumentEditor}.tsx`, `src/components/kanban/TaskFilterBar.tsx`, `src/components/analytics/{StatSummaryCards,WorkspaceAnalyticsPanel,TasksByColumnChart,DashboardOverview}.tsx`; berkas lama yang berubah: `WorkspaceDetailClient.tsx` (+3 dan +4), `dashboard/page.tsx` (+4), `BoardClient.tsx` (+63/-1), `KanbanColumn.tsx` (+3), `SortableTaskCard.tsx` (+3/-1), `BoardService.ts` (+70); test di `tests/unit/` dan fake `tests/fakes/InMemoryDocumentRepository.ts`. Total test 646 di 43 berkas (sebelum M6: 500 di 29). 21 commit (SQL 005, 6 Dokumen, 7 Cari/filter, 7 Analytics).

**Bukti M6 (27 November 2026):** lint, test, build hijau (keluaran pemilik). SQL 005: uji RLS di SQL Editor (Member mengubah `created_by`: berhasil sebelum 005, ditolak sesudah; hapus dokumen orang lain n=0 di keduanya), hitungan 41/19/25. Database nyata lewat sesi Playwright dengan akun nyata:
- Dokumen (API): Owner (buat, trim, kategori kosong menjadi null, daftar tanpa `content`, cari `%` dan `_`, filter kategori, PATCH parsial, 400 untuk `q` 101 karakter, PATCH kosong, judul spasi, tanpa judul, isi 50.001, UUID salah, 404 untuk dokumen tidak ada); Member (lihat dan ubah dokumen Owner 200, hapus dokumen Owner 403 dan dokumen tetap ada, buat dan hapus miliknya 200, `createdBy` di body diabaikan); Admin (ubah, buat, hapus dokumen Owner 200); non-anggota (daftar dan buat 404 "Workspace tidak ditemukan.", get/patch/delete 404 "Dokumen tidak ditemukan." identik dengan dokumen yang tidak ada).
- Dokumen (UI, browser nyata): Owner (alur penuh buat-ubah-simpan-muat ulang-cari-filter-hapus; klik ganda Simpan hanya 1 PATCH; judul spasi tanpa request; toast; dokumen tidak ada tanpa crash), Member (tombol Hapus tidak muncul di dokumen Owner, muncul di miliknya, toast sukses, workspace tidak cocok menjadi "Dokumen tidak ditemukan."), Admin (tombol Hapus muncul dan hapus dokumen Owner berhasil); 360 px tanpa scroll horizontal; kontras AA kecuali tombol destructive di Light (3,97; lihat 16.7).
- Filter task: API sebagai Owner (setiap kriteria, kombinasi, hasil kosong, 400 untuk nilai tidak valid, 404 board tidak ada, `no-store`, bentuk dan nilai task identik dengan `GET /api/boards/:id`), Member (200 dengan hasil benar), non-anggota (404 seragam, termasuk dengan filter), tanpa sesi (401 lebih dulu dari validasi). UI sebagai Owner: setiap filter dan kombinasinya, state kosong dan Reset, drag mouse dan keyboard tidak mengirim request move saat filter aktif dan berfungsi lagi sesudah Reset (urutan tetap setelah muat ulang), klik kartu tetap membuka dialog, 0 error console, 360 px tanpa scroll horizontal (filter terlipat, tombol Filter membuka), kontras AA di Light dan Dark.
- Analytics dan Dashboard: API sebagai Owner diukur sebagai selisih sebelum dan sesudah menambah board uji enam task (total +6, selesai +1, terlambat +1, persentase cocok; To Do +4, In Progress +1, Done +1; kolom bernama huruf kecil digabung; 5 deadline terdekat urut, task kolom Done dan tanpa deadline atau assignee tidak ikut; Workspace Pribadi tanpa board 200 dengan nol), Member (angka identik, tanpa deadline milik Owner, task Member sendiri muncul dengan status segera), non-anggota (404 seragam; dashboard hanya workspace miliknya tanpa kebocoran nama), tanpa sesi (401 `no-store`, UUID salah tetap 401). UI sebagai Owner: panel (grafik 5 batang, bilah progres beratribut benar, kolom bernama panjang), dashboard (3 deadline dengan badge), 0 error dan 0 peringatan console, 360 px tanpa scroll horizontal, kontras AA (teks 4,74 sampai 17,98; batang grafik 3,78 dan 4,74 terhadap ambang 3:1).
- Produksi (push `59053af`, 27 November 2026; dicek lewat Console browser di domain produksi): tanpa cookie `/api/health` 200 dan kelima rute baru (`/api/dashboard`, `/api/workspaces/:id/analytics`, `/api/workspaces/:id/documents`, `/api/documents/:id`, `/api/boards/:id/tasks`) membalas 401 dengan `Cache-Control: no-store`. Sebagai Owner: buat dokumen 200, baca isi, PATCH 200, daftar dengan `q` dan `category` 200 (1 hasil, tanpa `content`), analytics 200 (kunci `workspaceId`, `summary`, `tasksByColumn`, `recentActivity`), dashboard 200 (kunci `summary`, `upcomingDeadlines`), filter task 200 dan nilai tidak valid 400, hapus dokumen 200 (data uji dibersihkan). Cek visual UI di produksi (dashboard, panel analytics, Dokumen, filter board) belum dilaporkan.

### 2.10 Perubahan selama sesi uji final dan perapian (disetujui pemilik proyek, 29 November - 1 Desember 2026)

Sesi ini menguji semua butir yang sebelumnya berstatus "belum terbukti" (Konteks bagian 5), memperbaiki temuan yang terbukti, dan membekukan kode. Tidak ada kelas, tabel, kolom, policy, trigger, atau fungsi database baru; SQL tetap 41 policy, 19 trigger, 25 fungsi; ERD dan jumlah kelas di Class Diagram tidak berubah. Total test 659 di 43 berkas (sebelumnya 646). **Kode dibekukan di commit `1cf7308` (`origin/main`).** Commit sesi ini: `c4612af` (PRD M6), `496c8a0`, `fc962ff`, `c4e757b`, `a9e466a`, `fa410a4`, `15280ec`, `1cf7308`.

| # | Perubahan | Alasan |
|---|---|---|
| 1 | `wibDateTime(iso)` ("YYYY-MM-DD HH:mm WIB") menjadi satu fungsi di `lib/utils/deadline.ts`; `ReportService`, `CsvReportExporter`, dan `TextReportExporter` mengimpornya (tiga salinan lokal dihapus). Keluaran tidak berubah; +3 test | Duplikasi di tiga berkas (utang 16.6) |
| 2 | `ReportService`: pesan non-anggota diseragamkan menjadi "Board tidak ditemukan." (sama dengan board yang tidak ada) | Pesan tidak boleh membedakan (2.4 butir 8) |
| 3 | `TaskService.move`: pesan galat menjadi "Kolom tujuan bukan milik board yang sama." | Yang dicek board, bukan workspace (utang 16.4) |
| 4 | Entitas `Workspace` (6 throw) dan `WorkspaceMember` (4 throw) melempar `DomainValidationError` dengan pesan yang sama; `WorkspaceService.handleCatch` mengenali galat validasi lewat `instanceof DomainValidationError`, bukan potongan teks pesan. Konsekuensi: semua galat validasi dari dua entitas ini kini dibalas 400 `VALIDATION_ERROR` (dulu hanya dua pesan tertentu) | Pengenalan galat lewat tipe (setara `catch (ValidationException e)` di Java), bukan `e.getMessage().contains(...)` (utang 16.2) |
| 5 | `safeNextPath` menolak karakter kontrol (`\u0000`-`\u001F`, `\u007F`). Terbukti sebelum perbaikan: tab, newline, carriage return, NUL, dan DEL lolos; browser membuang tab/newline pada URL sehingga `/\t/host` dapat menjadi `//host` (open redirect). Backslash, `//host`, `/\host`, `javascript:`, spasi awal sudah ditolak. +10 test (19 test di `safeRedirect.test.ts`) | Celah open redirect (US-A2); 7.1 butir 8 |
| 6 | Tema (US-A4): `ThemeSync` menyinkronkan hanya saat nilai profil dari server berubah (`useRef`); `SettingsForm.handleThemeChange` memanggil PATCH dulu dan `setTheme` hanya setelah PATCH sukses, dengan state `savedTheme` untuk mengembalikan Select bila gagal. Struktur asli dipertahankan: Select tema menyimpan sendiri saat dipilih, tombol "Simpan" milik kolom nama. Terukur sebelum perbaikan (produksi): setelah memilih Light, DB berubah tetapi halaman tetap Dark dan `localStorage.theme` tertinggal sampai muat ulang penuh; dua kali ganti tema + simpan nama menghasilkan 4 PATCH (Select 1 + Simpan nama 1, masing-masing dua kali) | Akar masalah: `setTheme` dipanggil sebelum PATCH dan `ThemeSync` membalikkannya karena prop server masih lama. Catatan proses: perbaikan pertama (Fase 2) salah menafsirkan desain dan digantikan Fase 2b |
| 7 | Kontras WCAG AA (teks kecil 4,5:1): varian `destructive` di `components/ui/button.tsx` memakai `text-red-700 hover:text-red-800` di Light dan `dark:hover:text-red-300` di Dark; badge hitungan notifikasi di header `dark:bg-red-700`; tanggal di `/notifications` `text-neutral-600` di Light; badge prioritas High `text-amber-800` dan Urgent `text-red-700` di Light; penanda kolom Done `text-emerald-700` di Light | Terukur lewat sapuan seluruh teks (Light dan Dark): tombol Hapus 3,97 (hover Light 4,46, hover Dark 3,85), badge notifikasi Dark 2,89, tanggal Light 4,27, High 2,94, Urgent 4,11, Done 3,5. Sesudah: tombol Hapus 5,35/5,81 (Light normal/hover) dan 4,66/5,80 (Dark), badge 6,42, tanggal 7,04, High 6,51, Urgent 5,54, Done 5,14 |
| 8 | Chip label (`TaskCard`, `TaskDialog`): teks memakai `text-foreground`; warna label pilihan pengguna hanya tampil sebagai titik kecil, border, dan latar tint. Data label dan validasi `#RRGGBB` tidak berubah | Sebelumnya teks chip memakai warna label bebas sehingga bisa gagal (terukur 2,06 sampai 4,4) |
| 9 | Drag sentuh (US-D4): `PointerSensor` diganti `MouseSensor` di `BoardClient.tsx` (jarak 8 px tetap); `TouchSensor` (tunda 200 ms, toleransi 5), `KeyboardSensor`, dan array `sensors` konstan 3 elemen tidak berubah | Terbukti di ponsel nyata: tekan-tahan lalu geser tidak mengangkat kartu dan halaman ikut scroll; di emulasi sentuh drag dimulai lalu dibatalkan ("Drag dibatalkan"). Hipotesis `PointerSensor` ikut menangkap sentuhan dan bentrok dengan `TouchSensor` terbukti: sesudah perubahan drag sentuh berfungsi di emulasi dan ponsel nyata |
| 10 | Perapian: properti `cardRef` tak terpakai di `SortableTaskCard` dihapus; `DocumentEditor` memakai `parseMemberRole(myRole) ?? MemberRole.Member` (bukan cast); `Notification.markRead()` dipertahankan karena dipakai fake dan test | Kode mati dan cast tanpa pemeriksaan (utang 16.7) |

**Bukti sesi uji final (29 November - 1 Desember 2026; produksi `https://sync-space-qh7u.vercel.app` kecuali disebut lokal):**
- Visual UI M6 sebagai Owner: dashboard, panel analytics dengan grafik, Dokumen, dan filter board di Dark, Light, dan 360 px; 0 error console dan tanpa scroll horizontal.
- Hak akses lintas peran (Owner, Admin, Member, non-anggota) di UI, API, dan RLS. Member: buat board, tambah anggota, ubah peran, hapus task orang lain, hapus workspace, dan ubah board dibalas 403; ubah task dan komentar 200; `createdBy` palsu di body dokumen diabaikan. Admin: kelola board 200; ubah peran, tambah anggota sebagai Admin, dan hapus workspace 403; hapus dokumen milik Member 200. Non-anggota: 11 pembacaan dan 6 penulisan semuanya 404, tanpa kebocoran data. Pesan 404 untuk workspace nyata identik dengan workspace yang tidak ada pada enam endpoint; kalimatnya berbeda antar-endpoint ("Anda bukan anggota workspace ini." atau "Workspace tidak ditemukan."), bersifat kosmetik.
- `member_added` dan `member_removed` tercatat di activity log (teks tanpa nama anggota, keterbatasan M5); notifikasi `member_added` diterima akun yang ditambahkan; notifikasi `task_assigned` lintas pengguna diterima Member.
- Refresh token (`proxy.ts` dan Route Handler): dengan `expires_at` cookie digeser ke masa lalu, `/api/profile` 200, sesi diperbarui (+3600 detik) dan refresh token berganti, baik lewat API maupun navigasi halaman; refresh token rusak dibalas 401 `UNAUTHENTICATED` dan halaman dialihkan ke `/login?next=%2Fdashboard`.
- Performa dashboard (median 5 kali): 0 board 311 ms, 1 board 306 ms, 10 board 616 ms (`/api/dashboard`); `/api/workspaces/:id/analytics` 411, 413, 717 ms. Naik sekitar 30 ms per board (pola N+1, 16.7), di bawah target 2 detik.
- Ekspor di produksi sesudah perapian: CSV 200 (`text/csv; charset=utf-8`, `sep=,`, waktu berformat WIB) dan TXT 200.
- Tema lewat UI di produksi sesudah perbaikan: Light berlaku langsung, bertahan pada navigasi dan muat ulang, dan dipulihkan ke Dark.
- Kontras: sapuan seluruh teks di produksi (dashboard, notifikasi, workspace, board, dialog task; Light dan Dark) tidak menemukan teks di bawah ambang (terendah 4,65).
- Drag: mouse, keyboard, dan sentuh (emulasi CDP dan ponsel nyata) berfungsi; swipe cepat tidak memindahkan kartu; drag mati saat filter aktif; 0 error console.

### 2.11 Perubahan selama M8 polesan UI (disetujui pemilik proyek, 2-4 Desember 2026)

M8 hanya mengubah **gaya dan tata letak presentasional**. Tidak ada kelas domain, Service, Repository, Controller, policy, rute API, tabel, kolom, trigger, atau fungsi database yang berubah; tidak ada dependensi baru. Class Diagram dan ERD tidak terpengaruh. Total test tetap 659 di 43 berkas. Commit (semua di `origin/main`, push 4 Desember `1cf7308..aa2bfd5`): `8f4fe1c`, `76c32fd`, `be3d12f`, `a7e74f5`, `6bb472d`, `6f6e68d`, `1807141`, `cd8db93`, dan `aa2bfd5` (hanya dokumen: `docs/diagram/`). Rencana dan sistem desain ada di `docs/ui/UI_PLAN.md`.

| # | Perubahan | Alasan |
|---|---|---|
| 1 | Identitas visual: token OKLCH di `globals.css` dengan aksen indigo (`--primary`, `--ring`) dan teal untuk status selesai dan grafik (`--chart-1..5`); kartu satu tingkat lebih terang dari latar; `--font-heading` memakai Geist (Inter untuk isi, Geist Mono untuk angka). Light dan Dark | Aplikasi sebelumnya sepenuhnya abu-abu tanpa identitas. Kontras tiap pasangan diukur dengan canvas (terendah 4,63) |
| 2 | Ukuran kontrol: Button, Input, Select, Textarea setinggi 40 px; varian `sm`, `xs`, `icon-sm`, `icon-xs` mempertahankan ukuran visual tetapi memiliki area sentuh efektif 40 px lewat pseudo-elemen `after:` (membutuhkan `relative`); Badge `h-6 text-xs`; `DialogContent` maksimal `100dvh - 2rem` dan dapat di-scroll; tombol tutup dialog 40 px berlabel "Tutup dialog"; transisi memakai `motion-safe:` dan mati pada `prefers-reduced-motion` | Aturan Bagian 11 (target sentuh >= 40 px, kontras AA, layar 360 px). Sebelumnya tombol default 28 px dan banyak teks 10 px |
| 3 | Landing `/` ditulis ulang sebagai Server Component statis (`src/app/page.tsx`, `src/components/landing/KanbanMockup.tsx`): navbar, hero dengan tagline dan mockup Kanban dari CSS, enam kartu fitur (hanya fitur yang benar-benar ada), tiga langkah cara kerja, ajakan daftar, footer. Tanpa Service, API, atau gambar | Halaman awal sebelumnya hanya status dev. Tidak menyebut fitur yang ditunda (rich text, realtime, 3D, email) |
| 4 | Auth: komponen presentasional `AuthShell` (logo bertaut ke `/`, kartu terpusat, tautan "Kembali ke beranda") dipakai `/login` dan `/register`; tombol penuh lebar; skeleton pada fallback `Suspense` | Tampilan konsisten; logika form dan `safeNextPath` tidak berubah |
| 5 | Dashboard, header, daftar workspace, detail workspace, daftar board: heading `h1`/`h2` berurutan, breadcrumb dengan target 40 px, kartu dan baris anggota yang tidak meluber di 360 px, empty state (ikon + judul + satu kalimat + aksi), tombol ikon-only diberi `aria-label` di samping `title`. `DashboardHeader` setinggi minimal 56 px dengan navigasi dan `LogoutButton` 40 px | Konsistensi dan aksesibilitas. Cara tombol per peran ditampilkan (`PolicyFactory.forRole`) tidak berubah |
| 6 | Board: `TaskCard`, `KanbanColumn` (lebar tetap `min-w-72`), `SortableTaskCard` (hanya `className` fokus), `TaskFilterBar`, `ExportReportButton` (ikon), `LabelManager`, `BoardClient`, `TaskDialog`, `CommentSection` hanya berubah `className` dan markup pembungkus. `DndContext`, sensor (`MouseSensor`, `TouchSensor`, `KeyboardSensor`), `DragOverlay`, state, handler, dan validasi tidak berubah. Kolom Kanban tetap menggulir di dalam wadahnya, bukan halaman | Berkas klien besar diperlakukan KETAT. Diperiksa lewat filter `git diff` baris non-`className` dan uji perilaku setelahnya |
| 7 | Dokumen, notifikasi, pengaturan: daftar dan editor dokumen dirapikan; notifikasi belum dibaca ditandai titik dan huruf tebal (bukan hanya warna); `/settings` dipisah menjadi dua kartu (Profil dan Tampilan); input nama tampilan memakai `sm:flex-1` (di kolom vertikal `flex-1` menyusutkan tinggi input menjadi 35 px) | US-A4 dan Bagian 11 |
| 8 | Boundary global baru: `src/app/not-found.tsx` (404), `src/app/loading.tsx` (skeleton), `src/app/error.tsx` (`'use client'`; pesan tetap "Terjadi kesalahan. Silakan coba lagi.", tombol memanggil `reset()`, `error.message` dan `digest` tidak ditampilkan) | Bagian 11 (tidak ada halaman putih saat error; tidak membocorkan pesan mentah) |
| 9 | Warna `red-*`, `amber-*`, `emerald-*` terkalibrasi pada badge Terlambat/Segera/prioritas/Done dan varian `destructive` **dipertahankan** (bukan diganti token); teks chip label tetap `text-foreground` | Nilainya hasil sesi uji final (2.10 butir 7 dan 8) dan sudah terbukti AA |
| 10 | Proses: pekerjaan dibagi tiga agen CLI (agy, opencode, copilot) dengan satu agen per cakupan berkas; progres dicatat di bagian "Status Terkini (M8 UI)" pada `AGENTS.md`; agen dilarang commit dan push | Ketahanan bila salah satu agen kena batas penggunaan (terjadi pada opencode; agy melanjutkan Tahap 6-9) |

**Bukti M8 (4 Desember 2026):** lint, test (659/659), `tsc --noEmit`, dan build hijau pada kode yang di-push. Playwright dengan akun Owner, di lokal dan di produksi, pada lebar 360 dan 1280 px, Light dan Dark: 0 error console aplikasi (satu-satunya pesan adalah 404 yang disengaja pada halaman yang tidak ada); tanpa scroll horizontal halaman; kontras seluruh teks terendah 4,63 (tidak ada yang di bawah 4,5); teks terkecil 12 px; tidak ada tombol atau tautan di bawah 40 px; semua kontrol berlabel; urutan heading tidak melompat. Halaman produksi yang diukur: landing, login, register, 404, dashboard, daftar workspace, detail workspace, pengaturan, notifikasi, daftar dokumen. Lokal dengan data uji yang dihapus sesudahnya: board dengan task (prioritas, deadline terlambat dan segera, label, assignee), dialog task di 360 px, **ubah task lewat dialog (PATCH 200), kirim komentar (POST 200), drag mouse (POST move 200), drag keyboard (POST move 200)**, filter cari, ubah dan hapus dokumen lewat UI (PATCH 200, DELETE 200). Tema akun Owner tetap Dark.

**Keterbatasan dan belum terbukti (bahan Bab 5.2):**
- Halaman board, dialog task, dan editor dokumen belum diukur di produksi; kodenya sama dengan yang diuji di lokal.
- `error.tsx` belum dipicu (tidak ada cara aman memicu galat render); hanya lolos pemeriksaan tipe.
- Penanda notifikasi belum dibaca belum dilihat dengan data (akun Owner tidak punya notifikasi).
- UI peran Admin dan Member setelah polesan belum diukur ulang; drag sentuh di ponsel nyata dan Firefox/Safari belum diuji ulang setelah polesan.
- Header menjadi dua baris (sekitar 103 px) di 360 px. `CardDescription` bawaan masih `text-xs` di tempat yang tidak disentuh M8. Tombol Logout tampil dua kali di DOM (satu tersembunyi per breakpoint).

### 2.12 Integrasi desain ui_buatanTeman (M8b; disetujui pemilik proyek, 5 Desember 2026)

Desain antarmuka dirancang oleh Nahdiya Ilmy (prototipe `ui_buatanTeman`) dan diintegrasikan ke aplikasi oleh Diandra dengan agen AI (agy sebagai koordinator, opencode, copilot), commit `9fa7a7a`. Bagian ini **menggantikan tampilan yang dicatat pada 2.11** (token indigo-teal; font Inter dan Geist). Tidak ada kelas domain, Service, Repository, Controller, policy, rute API, `src/lib`, `src/proxy.ts`, atau skema database yang berubah (keluaran `git diff --stat b803d1d HEAD` untuk lapisan itu kosong).

| # | Perubahan | Alasan |
|---|---|---|
| 1 | Token dan tipografi baru: palet lavender-ungu dengan gradasi biru-ungu untuk aksi utama dan kartu statistik, Light dan Dark; font DM Sans (isi) dan Bricolage Grotesque (judul) lewat `next/font` | Desain rancangan Nahdiya menggantikan token M8 |
| 2 | Komponen presentasional baru: `ThemeToggle` (header), `ProgressRing` (dashboard), kartu statistik, kartu promo bergilir dan tab Masuk/Daftar di halaman login dan registrasi | Bagian dari rancangan desain |
| 3 | Logo SyncSpace di header mengarah ke `/`, dan landing `src/app/page.tsx` membaca status login lewat helper sesi yang sudah ada (`getSession` dari `lib/supabase/session.ts`) untuk menampilkan tombol "Buka Dashboard" bagi pengguna yang sudah login. Akibatnya `/` tidak lagi statis (dinamis karena membaca cookie) | Keputusan pemilik: sebelumnya logo tidak berfungsi dan landing tidak mengenali sesi sehingga pengguna yang sudah login tampak keluar |
| 4 | `ThemeToggle` memanggil `PATCH /api/profile` lebih dulu; kelas tema berubah setelah PATCH selesai | Urutan yang sama dengan 2.10 butir 6 agar tema tidak kembali sendiri |

**Bukti (5 Desember 2026, localhost, akun Owner, Playwright):** halaman publik (landing, login, register, 404) dan halaman dalam aplikasi (dashboard, daftar workspace, detail workspace, board, dokumen, notifikasi, pengaturan) pada 360 dan 1280 px, Light dan Dark: 0 error console aplikasi; tanpa scroll horizontal; kontras teks kecil terendah 4,56 dan teks besar terendah 3,46 (tombol nonaktif dikecualikan); satu `<h1>` per halaman. Fungsi sesudah restyle: ubah task lewat dialog (PATCH 200), komentar (POST 200), drag mouse (move 200) dan keyboard (move 200), ubah dan hapus dokumen lewat UI (200), ganti tema (PATCH 200, tersimpan di database, bertahan setelah pindah halaman dan muat ulang), klik logo kembali ke landing dengan sesi tetap. **Gerbang akhir dan produksi (6 Desember 2026):** untuk commit `9fa7a7a`, `npm run lint`, `npm test` (43 berkas, 659 test lulus), `npx tsc --noEmit`, dan `npm run build` hijau; commit di-push ke `origin/main` (`b803d1d..9fa7a7a`) dan deploy produksi terkonfirmasi (font baru aktif). Halaman publik produksi (landing, login, register, 404) pada 360 dan 1280 px, Light dan Dark: tanpa scroll horizontal, 0 error aplikasi (hanya 404 dan 401 yang disengaja), `/api/dashboard` tanpa sesi 401 `no-store`, `/dashboard` dialihkan ke `/login?next=%2Fdashboard`.

**Bukti produksi halaman dalam aplikasi (6 Desember 2026, akun Owner, Playwright):** dashboard, daftar workspace, detail workspace, board, daftar dan editor dokumen, notifikasi, dan pengaturan pada 360 dan 1280 px, Light dan Dark: 0 error dan warning console, tanpa scroll horizontal, tidak ada kontrol di bawah 40 px, semua kontrol berlabel, teks terkecil 12 px; kontras teks kecil terendah 4,50 (board, Light) dan teks besar terendah 3,93 (pengaturan, Light); teks "Total Task" (12 px, putih pada gradasi) terukur 4,74 dengan sampel piksel di localhost. Ganti tema di produksi: PATCH 200 sebelum kelas tema berubah, tersimpan di database, bertahan setelah pindah halaman dan muat ulang; logo mengarah ke `/` dengan tombol "Buka Dashboard"; ekspor CSV dan TXT membalas 200 dengan `Content-Disposition: attachment` dan `Cache-Control: no-store`, format salah 400. Editor dokumen tidak memiliki `<h1>`. Tema akun Owner dikembalikan ke Dark.

**Keterbatasan dan belum terbukti:** tab Masuk/Daftar setinggi 36 px dan indikator carousel promo 10 px (di bawah target 40 px); dua kolom isian di dialog task belum terverifikasi memiliki label terkait; editor dokumen tidak memiliki heading; tombol ganti tema dan Logout muncul ganda di DOM; landing menjadi dinamis; badge nomor langkah "3" di landing mode Light 4,39:1 (sedikit di bawah 4,5 untuk teks 14 px); log build mencatat `[session] gagal pada tahap: createClient` saat pembuatan halaman (helper sesi gagal dengan aman karena tidak ada konteks request); UI peran Admin/Member dan ponsel nyata belum diuji untuk tampilan baru.

---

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
- - `docs/sql/002_m2_workspace_hardening.sql`, `003_m3_board_task_hardening.sql`, dan `004_m5_kolaborasi_hardening.sql` melengkapi `schema.sql` (perubahan 2.3 butir 3, 2.4 butir 4, 2.7 butir 3). Tidak ada tabel atau kolom berubah, jadi ERD tetap. Setelah 004: 41 policy, 18 trigger, 24 fungsi di schema `public`. M4 tidak mengubah database.
- M7 tidak mengubah database (tidak ada tabel, kolom, policy, trigger, atau fungsi baru). ERD tetap.
- M6 menambah `docs/sql/005_m6_dokumen_hardening.sql` (fungsi `guard_document_immutable`, trigger `trg_document_immutable`: `workspace_id` dan `created_by` dokumen tidak dapat diubah; perubahan 2.9 butir 1). Tidak ada tabel, kolom, atau policy berubah, jadi ERD tetap. Setelah 005: 41 policy, 19 trigger, 25 fungsi di schema `public` (terbukti).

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
  lib/supabase (server.ts, client.ts, admin.ts) | validations | utils | result.ts | exporters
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
| Class 6 | `PermissionPolicy` (abstract), `OwnerPolicy`, `AdminPolicy`, `MemberPolicy`, `PolicyFactory.forRole()` | `domain/policies`, `domain/factories` |
| Class 7 | `ReportService`, `ReportData`, `ReportExporter` (interface), `CsvReportExporter`, `TextReportExporter` | `services/`, `lib/exporters/` |
| Tambahan M1 | `AuthRepository`, `ProfileRepository` (interface) dan implementasi Supabase; `AuthService`, `ProfileService`; controller auth/profil | `repositories/`, `services/`, `controllers/` |
| Tambahan M2 | `RepositoryError`; `WorkspaceRepository`, `UserDirectory` (interface) dan `SupabaseUserDirectory`; `WorkspaceService`; `workspaceController.ts` | `domain/`, `repositories/`, `services/`, `controllers/` |
| Tambahan M3 | `Priority` (enum); `Board`, `BoardColumn`, `TaskCard`, `Label` (entitas); `DomainValidationError`; `BoardRepository`, `BoardColumnRepository`, `TaskRepository`, `LabelRepository` (interface) dan `SupabaseBoardRepository`, `SupabaseBoardColumnRepository`, `SupabaseTaskRepository`, `SupabaseLabelRepository`; `BoardService`, `TaskService`; `boardController.ts`, `taskController.ts`, `labelController.ts` (fungsi) | `domain/`, `repositories/`, `services/`, `controllers/` |
| Tambahan M4 | `MoveTaskParams`; `TaskRepository.updatePositions`; `TaskService.move` | `services/`, `repositories/` |
| Tambahan M5 | `Comment`, `Notification`, `ActivityLog` (entitas); `ActivityAction`, `NotificationType` (enum); `CommentRepository`, `NotificationRepository`, `ActivityLogRepository` (interface) dan `SupabaseCommentRepository`, `SupabaseNotificationRepository`, `SupabaseActivityLogRepository`; `CommentService`, `NotificationService`, `ActivityService`; `commentController.ts`, `notificationController.ts`, `activityController.ts` (fungsi); `PermissionPolicy.canEditComment`/`canDeleteComment` | `domain/`, `repositories/`, `services/`, `controllers/` |
| Tambahan M7 | `ReportData`, `ReportSummary`, `ReportRow` (interface data); `ReportExporter` (interface), `CsvReportExporter`, `TextReportExporter`; `ReportService` (`ReportFormat`, `ReportFile`); `reportController.ts` (fungsi `exportReport`, `reportFormatSchema`); `ExportReportButton` (komponen); `parseContentDispositionFilename` (fungsi murni) | `lib/exporters/`, `services/`, `controllers/`, `components/kanban/`, `lib/utils/` |
| Tambahan M6 | `Document` (entitas; `DocumentRecord`, `documentFromRecord`); `DocumentRepository` (interface; `DocumentSummary`, `DocumentCreateInput`, `DocumentListFilters`) dan `SupabaseDocumentRepository` (turunan `SupabaseBaseRepository<Document>`; `escapeLikePattern`); `DocumentService`; `BoardService.listTasks` (`BoardTaskItem`); `AnalyticsService`; `documentController.ts`, `taskFilterController.ts`, `analyticsController.ts` (fungsi); fungsi murni `filterTasks` (generik), `computeTaskStats`, `countTasksByColumnName`, `pickUpcomingDeadlines`, `getDocumentChanges`; komponen `DocumentList`, `DocumentEditor`, `TaskFilterBar`, `StatSummaryCards`, `WorkspaceAnalyticsPanel`, `TasksByColumnChart`, `DashboardOverview` | `domain/entities/`, `repositories/`, `services/`, `controllers/`, `lib/utils/`, `lib/validations/`, `components/documents/`, `components/kanban/`, `components/analytics/` |

Catatan: `lib/utils/position.ts`, `lib/utils/deadline.ts`, dan `lib/utils/kanban.ts` berisi fungsi murni yang diuji Vitest.

Catatan M5: `lib/utils/time.ts`, `lib/utils/activity.ts`, `lib/utils/notificationEvents.ts`, dan `getDeadlineStatus` di `deadline.ts` berisi fungsi murni (atau konstanta) yang diuji Vitest.

**Aturan OOP:** state entitas `private` + method yang memvalidasi (mis. `TaskCard.changePriority`, `moveToColumn`, `isOverdue(now, isDone)`); Service bergantung pada interface; tidak ada query Supabase di View/Controller/Service; hak akses diputuskan oleh `PermissionPolicy`, bukan `if (role === ...)` yang tersebar.

### 8.2 Format hasil dan error
```ts
type Result<T> = { ok: true; data: T } | { ok: false; error: { code: ErrorCode; message: string } };
type ErrorCode = 'VALIDATION_ERROR'|'UNAUTHENTICATED'|'FORBIDDEN'|'NOT_FOUND'|'CONFLICT'|'INTERNAL';
// HTTP: 400, 401, 403, 404, 409, 500
```
Controller mengubah `Result` menjadi `NextResponse.json`. Service melempar/mengembalikan error domain; tidak pernah membocorkan pesan mentah Supabase.

## 9. Kontrak API (Route Handlers)

Semua endpoint kecuali `register` dan `login` butuh sesi (401 jika tidak ada). Body JSON.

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
| POST | `/api/tasks/:id/move` `{columnId,index}` | Pindah / urut (kontrak M4, lihat 2.5; menggantikan `position`) |
| PUT | `/api/tasks/:id/labels` `{labelIds[]}` | Set label task |
| GET, POST | `/api/tasks/:id/comments` | Komentar |
| PATCH, DELETE | `/api/comments/:id` | Komentar |
| GET, POST | `/api/workspaces/:id/labels` | Label |
| PATCH, DELETE | `/api/labels/:id` | Label |
| GET | `/api/notifications` (`?unread=true`) | Notifikasi |
| PATCH | `/api/notifications/:id/read` | Tandai dibaca |
| POST | `/api/notifications/read-all` | Tandai semua |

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
| `/workspaces/[id]/documents` dan `/workspaces/[id]/documents/[docId]` | Daftar dokumen (cari, filter kategori) dan editor teks biasa; `/documents` lintas workspace tidak dibuat (2.9 butir 9) | `/api/workspaces/:id/documents`, `/api/documents/:id` |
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

| Milestone | Isi | Selesai bila | Status |
|---|---|---|---|
| **M0 Setup** (hari 1-2) | Proyek Next.js, dependensi, env, Supabase project + `schema.sql`, GitHub, Vercel terhubung, halaman "Hello" online | URL Vercel hidup, koneksi Supabase terbukti | Terbukti |
| **M1 Auth dan profil** | US-A1..A4, middleware proteksi, tema | Registrasi-login-logout jalan online, tema tersimpan | Terbukti (refresh token belum teruji) |
| **M2 Workspace** | US-B1..B5, entitas + policy + repository + service + controller | Peran diuji 3 akun, unit test policy hijau | Terbukti (13 Nov) |
| **M3 Board dan Task** | US-D1..D3, D5, tampilan board | CRUD board/kolom/task jalan | Terbukti (14 Nov) |
| **M4 Drag-and-drop** | US-D4, fungsi posisi + tes | Posisi tersimpan setelah refresh, rollback saat gagal | Terbukti (15 Nov) |
| **M5 Kolaborasi dan Deadline** | US-E1..E3, F1, ditambah tugas tertunda M2 (notifikasi `member_added`, activity log anggota) | Komentar, log, notifikasi, indikator benar | Terbukti (19 Nov) |
| **M6 Dokumen, Cari, Analytics** | US-C1..C2, G1..G2, Dashboard | Filter gabungan dan statistik benar | Terbukti (27 Nov; catatan di 2.9 dan 16.7) |
| **M7 Ekspor laporan** | US-I1 + unit test exporter | CSV terbuka benar di Excel; error ditangani | Terbukti (21 Nov; catatan Excel di 2.8 butir 6-7) |
| **M8 Penyempurnaan** | UI mengikuti referensi, responsif, skeleton, toast, bug, uji penuh, deploy final | Semua TC lulus, dokumen laporan terisi | Belum |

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

### 16.1 Umum

- Referensi desain UI: akan dicari pemilik proyek sendiri (dibutuhkan sebelum M8; token warna dan tipografi mengikuti referensi). Sebelum itu, M1-M7 memakai tampilan shadcn/ui bawaan yang rapi dan netral.
- Tanggal Pertemuan 15 (UAS sudah pasti 8 Desember 2026).
- Nasib `activity_logs` saat workspace dihapus (saat ini ikut terhapus).

### 16.2 Utang teknis dari M2

- ~~**Wajib di M3:** kosongkan assignee sebelum anggota dihapus~~ **Selesai di M3** (terbukti di database nyata: assignee menjadi `null` setelah anggota dikeluarkan).
- Pencarian anggota via email membocorkan apakah sebuah email terdaftar (disyaratkan US-B3) dan belum ada pembatasan laju. Catat sebagai keterbatasan di laporan Bab 5.2.
- `WorkspaceService.handleCatch` mengenali galat validasi entitas lewat potongan teks pesan; `DomainValidationError` (M3) disiapkan sebagai pengganti. Penggantian di `WorkspaceService` belum diperiksa.
- `SupabaseWorkspaceRepository` masih memakai fallback `parseMemberRole(...) ?? Member` dan melewati diam-diam baris yang gagal dikonversi menjadi entitas.
- Penghapusan akun uji dari dashboard Supabase kemungkinan terhalang `workspaces.owner_id` (dugaan, belum diuji).

### 16.3 Utang teknis dan butir terbuka dari M3

- UI peran Admin belum diuji di browser (backend Admin lulus 8/8 di database nyata). Light mode hanya dilaporkan oleh agen uji, belum diukur terpisah.
- Data uji (label uji, workspace "Workspace Uji M2") dan akun uji ada di database yang sama dengan produksi; bersihkan sebelum demo.
- Celah balapan antara pengecekan isi kolom dan penghapusan kolom; `PUT labels` non-atomik. Catat sebagai keterbatasan di laporan Bab 5.2.
- Repository daftar (`listByWorkspace`, `listByColumnIds`) melewati baris yang gagal dikonversi menjadi entitas tanpa menampilkan galat.
- Setelah penghapusan kolom ditolak, dialog konfirmasi tetap terbuka (toast penolakan tampil).
- Diagram Class 5 belum memuat kelas tambahan M1, M2, dan M3.

### 16.4 Utang teknis dan butir terbuka dari M4

- Renumber non-atomik (satu update per task). Pada renumber lintas kolom, task sempat berada di kolom baru dengan posisi 1000; bila langkah kedua gagal urutan bisa kacau. Pemindahan bersamaan oleh dua pengguna: yang terakhir menang. Catat di laporan Bab 5.2.
- Pesan galat `targetColumn.boardId !== board.id` di `TaskService.move` berbunyi "bukan milik workspace yang sama"; yang dicek board. Perbaiki teksnya (kecil).
- Touch (TouchSensor 200 ms) belum diuji di perangkat nyata. UI Member dan Light mode belum diuji di browser untuk drag.
- Klien hanya memperbarui posisi task yang dipindah dari respons server; task lain di kolom yang dinomori ulang diperbarui pada refresh berikutnya (urutan relatif tetap benar).
- Diagram Class 5 belum memuat kelas M4 (`MoveTaskParams`, `TaskRepository.updatePositions`).

### 16.5 Utang teknis dan butir terbuka dari M5

**Keterbatasan (catat di laporan Bab 5.2):**
- Log `member_removed` untuk jalur keluar sendiri ditulis sebelum penghapusan baris anggota; bila penghapusan gagal, log sudah tercatat (2.7 butir 5).
- Notifikasi `task_commented` ke pembuat task yang sudah keluar workspace ditolak RLS; galat ditelan dan dicatat (perilaku benar, tetapi pembuat itu tidak dinotifikasi).
- Pencatatan activity dan notifikasi yang gagal hanya muncul di console server; tidak ada antrean ulang (2.7 butir 2).
- Teks activity `member_added` dan `member_removed` tidak memuat nama anggota yang ditambah atau dikeluarkan (metadata hanya berisi `role`). Perbaikan butuh perubahan di Service; ditunda ke M8.
- `ActivityFeed` tidak menyegarkan diri setelah aksi di halaman yang sama; data baru muncul saat dimuat ulang.
- Badge notifikasi hanya diperbarui oleh event dari halaman notifikasi atau saat berpindah halaman; perubahan dari tab lain baru terlihat saat navigasi.
- Notifikasi `task_*` tanpa tautan ke board (2.7 butir 10).
- Repository daftar notifikasi, komentar, dan activity melewati baris yang gagal dikonversi menjadi entitas tanpa menampilkan galat (sama seperti utang M3).
- Hapus komentar memakai `window.confirm`; gayanya berbeda dari dialog shadcn di bagian lain.

**Kode yang perlu dirapikan (M8 atau sesi perapian):**
- `Notification.markRead()` di entitas tidak dipakai repository (kode mati kecil).
- Isi ringkas `docs/sql/004_m5_kolaborasi_hardening.sql` belum dirangkum di 2.7 butir 3 (trigger +2, fungsi +2); isi rincian dari berkas SQL-nya.

**Belum terbukti:**
- UI peran Admin (backend Admin terbukti untuk komentar, activity, notifikasi).
- Touch (TouchSensor) di perangkat nyata.
- Activity dan notifikasi `member_added` dan `member_removed` lewat API (kode ditinjau dan diuji unit; `role_changed` terbukti di database nyata).
- Badge belum dibaca lintas pengguna di domain produksi dan lebar 360 px di produksi (keduanya terbukti di lokal).
- Light mode diukur dengan menghapus kelas `dark` pada `<html>` (CSS Light yang sama), bukan lewat `theme_preference`.
- Sinkronisasi tema dari profil: setelah menyimpan Light lewat `/settings`, halaman yang dimuat penuh tetap Dark dan `localStorage.theme` tertinggal dari profil. Pada pemuatan berikutnya tema kembali sama dengan profil. Penyebab belum dipahami (dugaan: balapan antara `ThemeSync` dan penerapan tema di mode dev). US-A4 mensyaratkan tema dipakai saat login berikutnya; periksa `ThemeSync.tsx` dan halaman `/settings` sebelum menyatakan ini bug.
- Uji "tandai satu notifikasi dibaca" saat ada dua notifikasi sempat menampilkan badge tidak berubah; uji ulang dengan satu notifikasi lulus, kegagalan pertama tidak dapat direproduksi.

**Data uji di database bersama:**
- Board "Uji M3" masih ada di "Workspace Uji M2" (terlihat 19 November).
- Baris `activity_logs` dan `notifications` dari uji M5 tetap ada setelah board uji dihapus (log append-only dan tidak dihapus oleh cascade board).
- Label uji dan lima akun uji (lihat Konteks Bagian 8). Putuskan pembersihan sebelum demo.

**Diagram:** Diagram Class 5 belum memuat kelas M5 (daftar di 2.7 butir 13).

### 16.6 Utang teknis dan butir terbuka dari M7

**Keterbatasan (catat di laporan Bab 5.2):**
- Excel membaca CSV ber-`sep=,` sebagai ANSI: karakter non-ASCII (mis. `é`) rusak jika file diklik dua kali. Solusi: Data > From Text/CSV, pilih UTF-8. Google Sheets menampilkan baris `sep=,` sebagai baris biasa. TXT tidak terpengaruh (2.8 butir 7).
- Awalan `'` anti CSV injection terlihat di Excel (sel `=1+1` tampil `'=1+1`). Kompromi standar yang disengaja.
- TXT: judul task yang berisi baris baru memecah tata letak daftar (CSV aman karena dibungkus kutip).
- Laporan disusun dari beberapa kueri berurutan (board, anggota, kolom, task, label, daftar anggota) tanpa transaksi; bila data berubah di tengah, laporan bisa sedikit tidak konsisten.
- Service memuat semua task board tanpa paginasi (cukup untuk data demo sekitar 100 task).
- Persentase dibulatkan ke bilangan bulat.
- Toast sukses/galat tampil di atas tengah layar dan menutupi tombol Ekspor selama beberapa detik.

**Kode yang perlu dirapikan (M8 atau sesi perapian):**
- Fungsi `wibDateTime` (format `YYYY-MM-DD HH:mm WIB`) ada di tiga berkas (`ReportService`, `CsvReportExporter`, `TextReportExporter`); jadikan satu fungsi di `lib/utils/deadline.ts`.
- Pesan `NOT_FOUND` di `ReportService` ada dua ("Board tidak ditemukan." dan "Anda bukan anggota workspace ini."). Jalur kedua praktis tidak tercapai karena RLS sudah menyembunyikan board dari non-anggota; seragamkan agar pesan tidak membedakan.

**Belum terbukti:**
- Tombol Ekspor di UI peran Admin (backend Admin terbukti 200; UI Owner dan Member terbukti).
- Unduhan di Firefox, Safari, dan perangkat sentuh nyata.
- CSV di Excel Mac, LibreOffice, dan Excel dengan region lain.
- Perilaku unduhan saat `revokeObjectURL` ditunda 1000 ms pada koneksi sangat lambat (kode ditinjau, tidak diuji).

**Data uji di database bersama:**
- Board uji M7 dan labelnya sudah dihapus (terbukti), kecuali label `b497d0c9-4896-4654-beba-adf7d809e06d` dari uji pertama yang penghapusannya belum terkonfirmasi; periksa dengan `DELETE /api/labels/<id>` (200 = ada lalu terhapus, 404 = sudah tiada).
- Baris `activity_logs` dari pembuatan dan penghapusan board/task uji tetap ada (append-only).
- Board "Uji M3", label uji lama, dan lima akun uji (lihat Konteks Bagian 8) masih ada. Putuskan pembersihan sebelum demo.

**Diagram:** Class Diagram akhir wajib memuat `ReportExporter` (interface) dengan `CsvReportExporter` dan `TextReportExporter`, serta `ReportService` dan `ReportData` (kelas inti, 2.6 butir 1).

### 16.7 Utang teknis dan butir terbuka dari M6

**Keterbatasan (catat di laporan Bab 5.2):**
- `AnalyticsService.dashboard` memakai kueri berurutan (satu kueri board per workspace dan satu kueri kolom per board, pola N+1). Cukup untuk data demo (sekitar 100 task), tetapi dapat melambat bila pengguna punya banyak workspace dan board.
- Filter kategori dokumen peka huruf besar/kecil ("Catatan" dan "catatan" dianggap dua kategori). Batas isi dokumen 50.000 karakter dihitung JavaScript (emoji 2 unit) sehingga sedikit lebih ketat dari database.
- Dokumen: teks biasa tanpa autosave, tanpa rich text, tanpa folder (ditunda, Bagian 3.2); tidak ada peringatan saat meninggalkan halaman dengan perubahan belum disimpan; setiap pengetikan pada pencarian menampilkan skeleton sejenak.
- Hapus dokumen yang gagal (403 atau 500) membiarkan dialog konfirmasi tetap terbuka dengan toast galat (pola sama dengan utang M3).
- Filter task hanya di klien dan tidak tersimpan (tanpa URL atau localStorage). Task yang baru dibuat saat filter aktif bisa tidak terlihat bila tidak cocok. Filter yang menunjuk kolom yang kemudian dihapus menghasilkan 0 hasil (tombol Reset tersedia). Pesan "Tidak ada task yang cocok dengan filter." juga muncul pada board kosong bila filter terisi.
- Ringkasan dashboard menghitung semua task di workspace pengguna, bukan hanya yang ditugaskan kepadanya; hanya "deadline terdekat" yang difilter ke pemilik. Judul kartu dashboard "Deadline Terdekat" juga membungkus kartu ringkasan statistik (penamaan sempit).
- `recentActivity` pada `GET /api/workspaces/:id/analytics` belum dipakai UI (2.9 butir 20).
- Kontras: tombol varian `destructive` bawaan shadcn (mis. "Hapus Dokumen") 3,97 di Light mode (di bawah AA 4,5); kemungkinan sama pada tombol Hapus lain (belum diukur). Perbaikan ada di `components/ui/button.tsx`. Placeholder input filter task di Light 4,54 (tipis di atas AA).

**Kode yang perlu dirapikan (M8 atau sesi perapian):**
- `DocumentEditor.tsx` memakai cast `myRole as MemberRole` tanpa pemeriksaan (nilai berasal dari server).
- Seragamkan gaya dialog konfirmasi hapus (dokumen memakai Dialog shadcn, komentar memakai `window.confirm`).
- Ukur ulang semua tombol destructive di Light dan perbaiki varian pada `components/ui/button.tsx`.

**Belum terbukti:**
- UI Analytics dan Dashboard sebagai Member dan Admin (API-nya terbukti untuk Member); UI filter task sebagai Member dan Admin (filter berjalan di klien dan tidak bergantung peran); UI Dokumen sebagai Admin untuk selain hapus dokumen Owner; API filter dan analytics sebagai Admin (jalur sama dengan Member); hapus dokumen milik Member oleh Admin (jalur sama dengan hapus dokumen Owner).
- Touch (TouchSensor 200 ms) di perangkat nyata, termasuk bahwa drag tetap mati saat filter aktif di layar sentuh; perilaku di Firefox dan Safari.
- Performa dashboard dengan banyak board.
- Tampilan UI M6 di domain produksi (alur API produksi sudah terbukti; cek visual dashboard, panel analytics, Dokumen, dan filter board belum dilaporkan).

**Data uji di database bersama:**
- Semua dokumen, board, dan label uji M6 sudah dihapus (terbukti sesudah tiap uji). Baris `activity_logs` dan `notifications` dari uji tetap ada (append-only).
- Board "Uji M3", label uji lama (termasuk `b497d0c9-4896-4654-beba-adf7d809e06d` yang belum terkonfirmasi terhapus), dan lima akun uji masih ada. Putuskan pembersihan sebelum demo.

**Diagram:** Class Diagram akhir (kelas inti, 2.6 butir 1) memuat `ReportExporter` dengan dua turunannya; `Document`, `DocumentService`, dan `AnalyticsService` dipilih bila muat dalam batas kelas inti. ERD tetap 12 tabel (M6 tidak mengubah tabel, kolom, atau policy).

### 16.8 Utang teknis dan butir terbuka setelah sesi uji final (kode beku di `1cf7308`)

**Terbukti dalam sesi ini (menggantikan daftar "belum terbukti" di 16.3 sampai 16.7):** refresh token di `proxy.ts`; `?next=` terhadap karakter kontrol (celah ditutup, 2.10 butir 5); sinkronisasi tema dan Light lewat `theme_preference` (2.10 butir 6); UI Analytics, Dashboard, filter, Ekspor, dan Dokumen sebagai Member dan Admin; API filter dan analytics sebagai Admin; hapus dokumen milik Member oleh Admin; `member_added` dan `member_removed`; notifikasi lintas pengguna di produksi; cek visual UI M6 di produksi; touch di ponsel nyata dan emulasi; kontras tombol destructive dan elemen lain.

**Keterbatasan (catat di laporan Bab 5.2):**
- Cookie sesi `sb-<ref>-auth-token` tidak `HttpOnly` (`SameSite=Lax`); perilaku bawaan `@supabase/ssr` untuk klien browser, sehingga dapat dibaca JavaScript bila ada celah XSS.
- `AnalyticsService.dashboard` kueri berurutan: sekitar 30 ms tambahan per board (terukur 2.10).
- Dukungan pena/stylus bergantung pada event mouse kompatibilitas sesudah `PointerSensor` diganti `MouseSensor`.
- Semua `DomainValidationError` dari `Workspace` dan `WorkspaceMember` dibalas 400, termasuk pesan "ID ... tidak boleh kosong." yang praktis tidak tercapai dari input pengguna.
- Kalimat `NOT_FOUND` untuk non-anggota berbeda antar-endpoint walau identik untuk workspace nyata dan yang tidak ada.
- Select tema tetap menampilkan nilai lama selama PATCH berjalan; toast galat pada jalur PATCH gagal belum dicek secara visual.
- `Notification.markRead()` hanya dipakai fake dan test.
- Latensi jaringan ke Vercel sempat tidak stabil (`ERR_HTTP2_PING_FAILED`, 0,7 sampai 12 detik); bukan temuan aplikasi dan tidak dipakai sebagai bukti performa.

**Belum terbukti:** unduhan Ekspor di Firefox, Safari, dan perangkat sentuh nyata; CSV di Excel Mac dan LibreOffice; kontras Dark untuk akun Member secara terpisah (CSS sama dengan Owner); perilaku pena/stylus.

**Data uji di database bersama:** board, dokumen, dan label uji sesi ini sudah dihapus. "Workspace Uji M2" dan akun uji (Owner, Admin, Member, testing1) dipertahankan sampai setelah demo 8 Desember; label `A-w424k`, `Bug`, dan `M-73uuw` masih ada. Baris `activity_logs` dan `notifications` dari uji tetap ada (append-only; akun `testing1` memiliki satu notifikasi `member_added` belum dibaca).

**Dokumen:** draf pembaruan `AGENTS.md` (pengecualian lapisan 7.1 butir 4 dan aturan skill) ditunda sampai setelah diagram dan menunggu persetujuan pemilik.

**Diagram:** kode beku di `1cf7308`; tidak ada kelas baru atau dihapus di sesi ini. Class Diagram dan ERD dibuat dari commit ini (Bagian 2.6, 16.6, 16.7).

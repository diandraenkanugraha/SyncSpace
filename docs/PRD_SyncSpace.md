# Tambalan PRD untuk M3 (salin ke docs/PRD_SyncSpace.md)

Commit yang disarankan: `docs(prd): catat perubahan M4 (move dengan index, drag-and-drop)`

---

## A. Ganti baris "Dibuat" di bagian atas dokumen

Ganti:

```
Dibuat: 8 November 2026, diperbarui 13 November 2026 - Status: M0-M2 terbukti (13 November 2026); fitur M3-M8 masih **Rancangan** sampai ada bukti implementasi
```

dengan:

```
diperbarui 15 November 2026 - Status: M0-M4 terbukti (15 November 2026); fitur M5-M8 masih **Rancangan** sampai ada bukti implementasi
```

---

## B. Tambahkan Bagian 2.4 setelah tabel Bagian 2.3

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

---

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

---

## C. Perbarui Bagian 7 (Model data)

Ganti butir hitungan setelah migrasi 002 dengan:

```
- `docs/sql/002_m2_workspace_hardening.sql` dan `docs/sql/003_m3_board_task_hardening.sql` melengkapi `schema.sql` (perubahan 2.3 butir 3 dan 2.4 butir 4). Tidak ada tabel atau kolom berubah, jadi ERD tetap. Setelah 003: 41 policy, 16 trigger, 22 fungsi di schema `public` (hitungan kueri `pg_policies`/`pg_trigger` non-internal/`pg_proc`).
```

---

## D. Tambahkan baris di tabel Bagian 8.1 (Kelas wajib)

| Tambahan M3 | `Priority` (enum); `Board`, `BoardColumn`, `TaskCard`, `Label` (entitas); `DomainValidationError`; `BoardRepository`, `BoardColumnRepository`, `TaskRepository`, `LabelRepository` (interface) dan `SupabaseBoardRepository`, `SupabaseBoardColumnRepository`, `SupabaseTaskRepository`, `SupabaseLabelRepository`; `BoardService`, `TaskService`; `boardController.ts`, `taskController.ts`, `labelController.ts` (fungsi) | `domain/`, `repositories/`, `services/`, `controllers/` |

Catatan: `lib/utils/position.ts`, `lib/utils/deadline.ts`, dan `lib/utils/kanban.ts` berisi fungsi murni yang diuji Vitest.

---

## E. Ganti Bagian 16.2 dengan 16.2 dan tambah 16.3

### 16.2 Utang teknis dari M2

- ~~**Wajib di M3:** kosongkan assignee sebelum anggota dihapus~~ **Selesai di M3** (terbukti di database nyata: assignee menjadi `null` setelah anggota dikeluarkan).
- Pencarian anggota via email membocorkan apakah sebuah email terdaftar (disyaratkan US-B3) dan belum ada pembatasan laju. Catat sebagai keterbatasan di laporan Bab 5.2.
- `WorkspaceService.handleCatch` mengenali galat validasi entitas lewat potongan teks pesan; `DomainValidationError` (M3) disiapkan sebagai pengganti. Penggantian di `WorkspaceService` belum diperiksa.
- `SupabaseWorkspaceRepository` masih memakai fallback `parseMemberRole(...) ?? Member` dan melewati diam-diam baris yang gagal dikonversi menjadi entitas.
- Penghapusan akun uji dari dashboard Supabase kemungkinan terhalang `workspaces.owner_id` (dugaan, belum diuji).

### 16.3 Utang teknis dan butir terbuka dari M3

- UI peran Admin belum diuji di browser (backend Admin lulus 8/8 di database nyata). Light mode hanya dilaporkan oleh agen uji, belum diukur terpisah.
- Data uji (board "Uji M3", label uji) dan akun uji ada di database yang sama dengan produksi; bersihkan sebelum demo.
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

---

## F. Bagian 13 (Milestone)

Tidak ada perubahan pada tabel milestone. Pada baris **M3** boleh ditambahkan catatan "Terbukti 14 November 2026".

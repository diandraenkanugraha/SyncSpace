# Rencana Polesan UI/UX SyncSpace (Milestone M8)

Dokumen ini menjadi acuan tunggal untuk seluruh agen yang mengerjakan polesan UI/UX SyncSpace (M8) tanpa memerlukan konteks percakapan sebelumnya.

---

## 1. Tujuan dan Batasan

### Kondisi Kode (Fakta — Dilarang Diubah)
- **Kode dibekukan pada commit `1cf7308`** (`origin/main`).
- **Yang boleh diubah:** kelas Tailwind CSS, token CSS tema di `src/app/globals.css`, teks UI berbahasa Indonesia, markup/tata letak presentasional, komponen presentasional baru, halaman landing `/` (Server Component statis tanpa Service/Repository/API baru), serta berkas `loading.tsx`, `error.tsx`, dan `not-found.tsx` presentasional.
- **Yang DILARANG keras diubah:**
  - Kelas domain (`src/domain/**`), Service (`src/services/**`), Repository (`src/repositories/**`), Controller (`src/controllers/**`), `PermissionPolicy`, Route Handler API (`src/app/api/**`), dan `schema.sql`.
  - Logika state, handler, validasi, payload API, serta logika `@dnd-kit` (sensor, posisi/index, `resolveDropIndex`/`applyMove`, optimistic rollback).
  - Cara tombol ditampilkan per peran (hak akses UI harus tetap sesuai PRD Bagian 4; hanya gaya yang boleh diubah).
  - **Berkas klien besar (`BoardClient.tsx`, `TaskDialog.tsx`, `WorkspaceDetailClient.tsx`):** KETAT — hanya boleh mengubah `className` dan markup presentasional.
- **Stack:** Tailwind CSS v4, shadcn (`radix-mira`), `@hugeicons/react` + `@hugeicons/core-free-icons`, `next-themes`, `recharts`, font Inter (`--font-sans`), Geist (`--font-geist-sans` untuk `--font-heading`), dan Geist Mono (`--font-geist-mono`).
- **Larangan tambahan:** Tanpa Motion/Three.js, tanpa dependensi baru, tanpa `shadcn add` tanpa persetujuan pemilik, tanpa commit/push/merge/worktree, dan jangan membaca `.env*`.

### Definisi Selesai (Definition of Done M8)
- `npm run lint`, `npm test`, dan `npm run build` semuanya hijau.
- 0 error console dan 0 warning hydration di browser (desktop & 360 px, Light & Dark).
- Tidak ada scroll horizontal pada viewport lebar `360 px` di seluruh rute (kecuali area scroll-x papan Kanban itu sendiri).
- Kontras WCAG AA: ≥ `4,5:1` untuk teks kecil dan ≥ `3:1` untuk teks besar/elemen grafis pada mode **Light dan Dark**.
- Target sentuh efektif seluruh elemen interaktif ≥ `40 px`.
- Fokus keyboard (`focus-visible`) terlihat jelas di seluruh kontrol.
- Semua kontrol form berlabel; seluruh tombol ikon-only memiliki `aria-label` (atau `sr-only`) yang deskriptif dalam bahasa Indonesia.
- Menghormati `prefers-reduced-motion` pada seluruh transisi dan animasi.
- `git diff --stat` hanya memuat berkas dalam cakupan M8 dan bebas perubahan logika.

---

## 2. Sistem Desain

### Identitas Visual & Kalibrasi Kontras
- **Karakter:** tenang, fokus, produktif.
- **Warna:** satu aksen utama **indigo** (`--primary`); **teal** hanya untuk status selesai/sukses; **merah** dan **amber** hanya untuk status Terlambat/Segera/Destructive.
- **Nilai kontras sesi uji final (WAJIB dipertahankan, jangan diturunkan):**
  - Terlambat Light: `6,96` | Segera Light: `6,32`
  - Dark Terlambat/Segera: `5,42` dan `9,35`
  - Prioritas High Light: `6,51` | Urgent Light: `5,54`
  - Penanda kolom Done Light: `5,14`

### Token CSS Awal (`src/app/globals.css`)
> **Hasil Ukur Kontras Canvas (Tahap 1, 3 Des 2026 — Chromium `<canvas>` 2D + komposit alfa terhadap `--card`):**
> `classList.contains('dark')` terverifikasi `false` untuk Light dan `true` untuk Dark. Seluruh pasangan teks lolos ≥ `4,5:1` dan seluruh pasangan grafis/chart lolos ≥ `3,0:1`.
>
> | Pasangan Token / Elemen | Light (`isDark=false`) | Dark (`isDark=true`) | Ambang |
> |---|---|---|---|
> | `foreground` vs `background` | `18,62` | `17,34` | ≥ 4,50 |
> | `card-foreground` vs `card` | `19,43` | `16,00` | ≥ 4,50 |
> | `primary-foreground` vs `primary` | `6,08` | `8,17` | ≥ 4,50 |
> | `secondary-foreground` vs `secondary` | `15,72` | `13,85` | ≥ 4,50 |
> | `muted-foreground` vs `muted` | `6,55` | `6,75` | ≥ 4,50 |
> | `muted-foreground` vs `card` | `7,47` | `7,80` | ≥ 4,50 |
> | `muted-foreground` vs `background` | `7,16` | `8,45` | ≥ 4,50 |
> | `accent-foreground` vs `accent` | `15,46` | `12,97` | ≥ 4,50 |
> | `primary` vs `card` (link/ring) | `6,34` | `7,55` | ≥ 3,00 |
> | `destructive` normal vs `card` | `5,38` | `6,18` | ≥ 4,50 |
> | `destructive` hover vs `card` (Light) | `8,36` | *(belum terukur langsung; class hover Dark)* | ≥ 4,50 |
> | `chart-1` vs `card` | `6,34` | `7,55` | ≥ 3,00 |
> | `chart-2` vs `card` | `4,46` | `7,71` | ≥ 3,00 |
> | `chart-3` vs `card` | `4,29` | `8,37` | ≥ 3,00 |
> | `chart-4` vs `card` | `3,62` | `6,53` | ≥ 3,00 |
> | `chart-5` vs `card` | `7,95` | `5,56` | ≥ 3,00 |

- **Light (`:root`):**
  - `--background`: `oklch(0.985 0.004 95)` (sedikit hangat)
  - `--foreground`: `oklch(0.16 0.01 265)`
  - `--card` / `--popover`: `oklch(1 0 0)` (lebih terang dari background)
  - `--primary`: `oklch(0.50 0.19 270)` (indigo)
  - `--primary-foreground`: `oklch(0.985 0 0)` (putih)
  - `--secondary` / `--muted` / `--accent`: `oklch(0.955 0.006 265)`
  - `--muted-foreground`: `oklch(0.45 0.015 265)` (pastikan ≥ 4,5:1 terhadap `--background` & `--card`)
  - `--border` / `--input`: `oklch(0.89 0.008 265)`
  - `--ring`: `var(--primary)`
  - `--destructive`: `oklch(0.55 0.22 27)`
- **Dark (`.dark`):**
  - `--background`: `oklch(0.16 0.005 265)`
  - `--foreground`: `oklch(0.96 0.005 265)`
  - `--card` / `--popover`: `oklch(0.205 0.008 265)` (satu tingkat lebih terang dari background)
  - `--primary`: `oklch(0.74 0.14 275)` (indigo lembut)
  - `--primary-foreground`: `oklch(0.16 0.01 270)` (gelap, kontras ≥ 4,5:1 terhadap `--primary`)
  - `--secondary` / `--muted` / `--accent`: `oklch(0.25 0.01 265)`
  - `--muted-foreground`: `oklch(0.74 0.01 265)`
  - `--border`: `oklch(1 0 0 / 12%)` | `--input`: `oklch(1 0 0 / 16%)`
  - `--ring`: `var(--primary)`
  - `--destructive`: `oklch(0.70 0.19 22)`
- **Chart (`--chart-1..5`):** berbasis indigo dan teal yang lolos rasio grafis ≥ `3:1` terhadap `--card` di Light dan Dark:
  - Light: `--chart-1: oklch(0.52 0.19 270)`, `--chart-2: oklch(0.55 0.14 180)`, `--chart-3: oklch(0.60 0.15 250)`, `--chart-4: oklch(0.62 0.12 195)`, `--chart-5: oklch(0.45 0.15 285)`
  - Dark: `--chart-1: oklch(0.74 0.14 275)`, `--chart-2: oklch(0.72 0.13 180)`, `--chart-3: oklch(0.76 0.12 250)`, `--chart-4: oklch(0.68 0.11 195)`, `--chart-5: oklch(0.66 0.14 285)`
- **Sidebar (`--sidebar*`):** pertahankan konsisten dengan token utama (`--sidebar: var(--card)`, `--sidebar-primary: var(--primary)`, `--sidebar-ring: var(--ring)`, dst.).
- **Heading font:** ubah `--font-heading` di `@theme inline` dari `var(--font-sans)` menjadi `var(--font-geist-sans)` agar judul memakai Geist sesuai stack.

### Tipografi
- **Metadata / label sekunder:** `12 px` (`text-xs`).
- **Teks isi / kontrol form / tombol:** `14–16 px` (`text-sm` / `text-base`).
- **Judul seksi:** `18–20 px` (`text-lg` / `text-xl`), `font-heading font-semibold`.
- **Judul halaman:** `24–30 px` (`text-2xl` / `text-3xl`), `font-heading font-semibold tracking-tight`.
- **Larangan:** Dilarang teks `< 12 px` (`text-[10px]`, `text-[11px]`, `text-[0.625rem]`) di kontrol, timestamp, atau label, kecuali badge ringkas dengan kontras terbukti ≥ `4,5:1`.
- **Angka statistik:** gunakan `font-mono tabular-nums` (Geist Mono).

### Bentuk, Spasi, dan Lebar Konten
- **Radius:** pertahankan `--radius: 0.625rem`.
- **Kartu:** border tipis (`border border-border` atau `ring-1 ring-border`) + bayangan sangat halus (`shadow-xs`).
- **Spasi:** kelipatan `4 px` (`gap-2`, `gap-3`, `gap-4`, `gap-6`, `p-4`, `p-6`).
- **Lebar maksimum konten:**
  - Landing `/`: `max-w-6xl`
  - Dashboard `/dashboard`: `max-w-5xl`
  - Workspace detail `/workspaces/[id]` & daftar `/workspaces`: `max-w-4xl` (daftar grid bisa hingga `max-w-5xl`)
  - Board `/boards/[id]`: `max-w-7xl`
  - Form auth (`/login`, `/register`): `max-w-sm` atau `max-w-md`
  - Editor dokumen & settings: `max-w-3xl` / `max-w-2xl`

### Spesifikasi Komponen UI (`src/components/ui/*` — hanya `className`/`cva`)
- **`button.tsx`:**
  - `default`: `h-10 px-4 text-sm` (40 px)
  - `sm`: `h-9 px-3 text-xs relative after:absolute after:-inset-y-0.5 after:inset-x-0` (tinggi visual 36 px, target sentuh efektif ≥ 40 px)
  - `lg`: `h-11 px-5 text-sm` (44 px)
  - `icon`: `size-10` (40×40 px)
  - `icon-sm`: `size-9 relative after:absolute after:-inset-0.5` (36 px visual, 40 px sentuh efektif) — atau gunakan `size-10` untuk konsistensi penuh.
  - `xs` / `icon-xs`: hindari pemakaian di UI; jika dipertahankan di `cva`, pastikan pemanggil memakai `sm` atau `default`/`icon`.
- **`input.tsx`:** `h-10 px-3 py-2 text-sm` (40 px).
- **`select.tsx` (`SelectTrigger`):** `data-[size=default]:h-10 data-[size=sm]:h-9 text-sm`; `SelectItem` `min-h-10 text-sm`.
- **`textarea.tsx`:** `min-h-24 px-3 py-2 text-sm`.
- **`badge.tsx`:** naikkan ukuran dasar ke `text-xs` (12 px) dan `h-6 px-2.5` agar mudah dibaca dan lolos kontras.
- **`card.tsx`:** `text-sm/relaxed` untuk isi, `CardTitle` `text-base font-semibold`, `shadow-xs`.
- **`dialog.tsx` (`DialogContent`):** tambahkan `max-h-[calc(100dvh-2rem)] overflow-y-auto` agar di 360 px tidak melebihi viewport dan tetap bisa di-scroll; tombol tutup pakai `size="icon"` (`size-10`) dengan `aria-label="Tutup dialog"`.
- **`skeleton.tsx`:** gunakan `motion-safe:animate-pulse motion-reduce:animate-none`.
- **`sonner.tsx`:** pertahankan styling berbasis token `--popover`, `--popover-foreground`, `--border`, `--radius`.

### Pola State, Gerak, dan Ikon
- **Loading:** skeleton yang meniru bentuk kartu/daftar/kolom asli.
- **Empty:** ikon (`size-8 text-muted-foreground`) + judul singkat + satu kalimat penjelas + tombol CTA utama.
- **Error:** pesan ramah berbahasa Indonesia + tombol `"Coba lagi"`; dilarang menampilkan pesan galat mentah server/Supabase.
- **Gerak:** transisi CSS `duration-150` atau `duration-200` (`transition-colors`, `transition-shadow`, dialog/kartu masuk). Wajib menambahkan `motion-reduce:transition-none motion-reduce:animate-none` (atau prefix `motion-safe:`).
- **Ikon:** hanya `hugeicons`, ukuran standar `size-4` di tombol/inline dan `size-5` di judul kartu/section, dengan satu ketebalan stroke konsisten (`strokeWidth={2}`).

---

## 3. Spesifikasi Landing Page `/` (`src/app/page.tsx`)

Server Component statis (tanpa Service, Repository, atau endpoint API baru). Metadata `title` (`"SyncSpace"`) dan `description` (`"One Space. Every Idea. Every Task."`) tetap di `src/app/layout.tsx`. Navigasi area terproteksi tetap memakai header atas (`DashboardHeader`).

1. **Navbar lengket (`sticky top-0 z-40`):** logo/nama `SyncSpace` di kiri, tombol `Masuk` (`/login`, ghost/outline) dan `Daftar` (`/register`, primary) di kanan. Responsif di 360 px tanpa meluap.
2. **Hero:**
   - Tagline: `"One Space. Every Idea. Every Task."`
   - Satu kalimat nilai yang ringkas tentang mengelola workspace tim, papan Kanban, dokumen, dan deadline dalam satu tempat.
   - CTA utama: `"Daftar Gratis"` → `/register` dan CTA sekunder: `"Masuk"` → `/login`.
   - Mockup papan Kanban 3 kolom (`To Do`, `In Progress`, `Done`) murni CSS/HTML markup (tanpa gambar eksternal, tanpa library tambahan, `aria-hidden="true"`).
3. **Fitur Utama (6 kartu, HANYA fitur nyata SyncSpace):**
   1. Workspace dan peran (Owner, Admin, Member)
   2. Kanban drag-and-drop
   3. Dokumen teks biasa dengan kategori dan pencarian
   4. Komentar dan activity log
   5. Deadline dan notifikasi dalam aplikasi
   6. Analytics dan ekspor CSV/TXT
   > **Dilarang menyebut:** rich text, realtime, autosave, 3D, atau email.
4. **Cara Kerja (3 langkah):** (1) Buat Workspace & undang tim, (2) Susun Board & Task dengan deadline, (3) Pantau progres lewat Analytics & ekspor laporan.
5. **Pita Ajakan Daftar:** ajakan singkat + tombol `"Daftar Gratis"` → `/register`.
6. **Footer:** nama & tagline `"One Space. Every Idea. Every Task."` + keterangan `"Proyek UAS PBO 2026"`.

---

## 4. Daftar Halaman dan Checklist Verifikasi

### 4.1 `/` — Landing Page
- **Berkas disentuh:** `src/app/page.tsx`
- **Tata letak:** Navbar lengket → Hero 2 kolom di desktop (1 kolom di 360 px) dengan mockup Kanban CSS → Grid 6 kartu fitur (`sm:grid-cols-2 lg:grid-cols-3`) → 3 langkah Cara Kerja → Pita CTA → Footer (`max-w-6xl`).
- **Dipertahankan:** Server Component statis tanpa state/fetch; tidak memanggil `/api/health` atau API lain.
- **Checklist isu ditutup:**
  - [ ] Hapus warna hardcoded `bg-gray-50 dark:bg-gray-900` / `blue-*` dan ganti token semantik (`bg-background`, `bg-card`, `text-primary`).
  - [ ] Tambahkan CTA nyata menuju `/login` dan `/register` (target sentuh ≥ 40 px).
  - [ ] Pastikan mockup Kanban `aria-hidden="true"` dan tidak menyebabkan scroll horizontal di 360 px.

### 4.2 `/login` & `/register` — Autentikasi
- **Berkas disentuh:** `src/app/(auth)/login/page.tsx`, `src/app/(auth)/register/page.tsx`
- **Tata letak:** Kontainer tengah `min-h-screen flex items-center justify-center px-4 py-10` dengan Card `max-w-sm` (atau `max-w-md`), header ringkas merek SyncSpace, form berlabel penuh, tombol submit lebar penuh `h-10`, dan tautan pindah `/register` ↔ `/login`.
- **Dipertahankan:** State form, Suspense fallback, logika fetch `/api/auth/*`, `safeNextPath` redirect, dan penerapan preferensi tema dari respons.
- **Checklist isu ditutup:**
  - [ ] Semua `Input` dan `Button` memakai tinggi standar `h-10` (≥ 40 px).
  - [ ] Semua label teks ≥ 12 px (`text-sm` untuk label & input, `text-xs` untuk catatan/helper).
  - [ ] Warna error/border memakai token `destructive`, fokus keyboard terlihat.

### 4.3 `/dashboard` — Ringkasan Dashboard
- **Berkas disentuh:** `src/app/(dashboard)/dashboard/page.tsx`, `src/components/analytics/DashboardOverview.tsx`, `src/components/analytics/StatSummaryCards.tsx`
- **Tata letak:** Kontainer `max-w-5xl mx-auto px-4 py-8 space-y-6`. Bagian atas: kartu sapaan + aksi cepat (`Buka Workspace`, `Logout`). Bagian tengah: 4 kartu statistik (`StatSummaryCards` grid `grid-cols-2 lg:grid-cols-4`). Bagian bawah: daftar deadline terdekat dengan badge status Terlambat/Segera.
- **Dipertahankan:** `ThemeSync`, fetch `/api/dashboard` dengan `AbortController`, `retryLoad`, atribut `aria` pada progressbar, format waktu WIB, dan tautan target deadline.
- **Checklist isu ditutup:**
  - [ ] Ganti warna hardcoded `red-*`/`amber-*`/`emerald-*`/`neutral-*` non-kalibrasi dengan token atau kelas terkalibrasi yang menjaga nilai kontras sesi uji final (Terlambat Light `6,96`, Segera Light `6,32`, Dark `5,42`/`9,35`, Done `5,14`).
  - [ ] Angka statistik memakai `font-mono tabular-nums`.
  - [ ] Teks metadata/deadline minimal `12 px` (`text-xs`), tombol retry/aksi ≥ 40 px.
  - [ ] Skeleton loading meniru 4 kartu statistik + daftar deadline.

### 4.4 `/workspaces` — Daftar Workspace
- **Berkas disentuh:** `src/app/(dashboard)/workspaces/page.tsx`
- **Tata letak:** Kontainer `max-w-4xl mx-auto px-4 py-8 space-y-6`. Header judul + tombol `"Buat Workspace"`. Grid kartu workspace (`sm:grid-cols-2 lg:grid-cols-3`) dengan badge peran & tipe, deskripsi terpotong rapi.
- **Dipertahankan:** Dialog buat workspace, validasi, state loading/empty, dan toast.
- **Checklist isu ditutup:**
  - [ ] Tambahkan panel error inline + tombol `"Coba lagi"` bila fetch gagal (atau pertahankan pola toast + fallback jelas tanpa mengubah logika API).
  - [ ] Empty state memakai pola standar (ikon + judul + satu kalimat + CTA).
  - [ ] Pastikan semua tombol dan kartu link memiliki target sentuh ≥ 40 px dan tanpa teks `< 12 px`.

### 4.5 `/workspaces/[id]` — Detail Workspace
- **Berkas disentuh:** `src/app/(dashboard)/workspaces/[id]/page.tsx`, `src/app/(dashboard)/workspaces/[id]/WorkspaceDetailClient.tsx`, `src/components/kanban/BoardList.tsx`, `src/components/analytics/WorkspaceAnalyticsPanel.tsx`, `src/components/analytics/TasksByColumnChart.tsx`, `src/components/collaboration/ActivityFeed.tsx`
- **Tata letak:** Kontainer `max-w-4xl mx-auto px-4 py-8 space-y-6`. Breadcrumb → kartu info workspace & aksi peran → Daftar Board (`BoardList`) → Panel Analytics (`WorkspaceAnalyticsPanel` + `TasksByColumnChart`) → Daftar Anggota & aksi peran → `ActivityFeed`.
- **Dipertahankan (KETAT pada `WorkspaceDetailClient.tsx`):** `PolicyFactory`, guard peran Owner/Admin/Member/self, seluruh handler CRUD workspace/member, dan struktur modal.
- **Checklist isu ditutup:**
  - [ ] Semua tombol ikon-only (edit/hapus anggota/board) diberi `aria-label` bahasa Indonesia yang jelas dan target sentuh ≥ 40 px.
  - [ ] `TasksByColumnChart` memakai warna token `--chart-1..5` (lolos kontras grafis ≥ 3:1 Light & Dark).
  - [ ] Ganti warna hardcoded `neutral-*`/`gray-*` pada timestamp/metadata ke `text-muted-foreground` (pastikan kontras ≥ 4,5:1).
  - [ ] Tidak ada teks `< 12 px` dan tidak ada overflow horizontal di 360 px.

### 4.6 `/boards/[id]` — Papan Kanban & Dialog Task
- **Berkas disentuh:** `src/app/(dashboard)/boards/[id]/page.tsx`, `src/app/(dashboard)/boards/[id]/BoardClient.tsx`, `src/components/kanban/TaskDialog.tsx`, `src/components/kanban/KanbanColumn.tsx`, `src/components/kanban/SortableTaskCard.tsx`, `src/components/kanban/TaskCard.tsx`, `src/components/kanban/TaskFilterBar.tsx`, `src/components/kanban/LabelManager.tsx`, `src/components/collaboration/CommentSection.tsx`, `src/components/kanban/ExportReportButton.tsx`
- **Tata letak:** Kontainer `max-w-7xl mx-auto px-4 py-6 space-y-4`. Breadcrumb → Header board (nama, deskripsi, `ExportReportButton`, `LabelManager`, Tambah Kolom) → `TaskFilterBar` + banner info saat filter aktif → area papan Kanban horizontal (`overflow-x-auto`) dengan kolom `w-72 sm:w-80`.
- **Dipertahankan (KETAT pada `BoardClient.tsx`, `TaskDialog.tsx`, `KanbanColumn.tsx`, `TaskCard.tsx`, `TaskFilterBar.tsx`):**
  - `BoardClient.tsx`: sensor (`MouseSensor`, `TouchSensor`, `KeyboardSensor`), `resolveDropIndex`/`applyMove`, optimistic snapshot/rollback, endpoint `/move`, disable reorder saat filter, announcements.
  - `TaskDialog.tsx`: validasi, payload API task-label, konversi waktu WIB, policy delete, dan komentar.
  - `KanbanColumn.tsx`: `useDroppable` refs/IDs, `SortableContext`, policy guards, request CRUD.
  - `TaskCard.tsx`: keyboard semantics (Enter/Space), deadline status, priority, dot/tint warna label dengan `text-foreground`.
  - `TaskFilterBar.tsx`: sentinel `all`, mapping, callback, dan perilaku expand mobile.
- **Checklist isu ditutup:**
  - [ ] Target sentuh tombol tambah/edit/hapus kolom, tombol aksi di `TaskDialog`, dan chip/kontrol filter ≥ 40 px.
  - [ ] Tombol ikon-only di kolom & label memiliki `aria-label` deskriptif (bukan hanya `title`).
  - [ ] Pertahankan nilai kontras terkalibrasi badge prioritas (High `6,51`, Urgent `5,54`), penanda kolom Done (`5,14`), dan chip label (`text-foreground`).
  - [ ] `TaskDialog` di 360 px muat dalam viewport (`max-h-[calc(100dvh-2rem)] overflow-y-auto`) tanpa scroll horizontal.
  - [ ] Hilangkan teks `< 12 px` di kartu task, filter bar, dan komentar.

### 4.7 `/workspaces/[id]/documents` — Daftar Dokumen
- **Berkas disentuh:** `src/app/(dashboard)/workspaces/[id]/documents/page.tsx`, `src/components/documents/DocumentList.tsx`
- **Tata letak:** Kontainer `max-w-4xl mx-auto px-4 py-8 space-y-6`. Breadcrumb → header kartu Dokumen + tombol `"Dokumen Baru"` → baris cari judul & filter kategori → daftar dokumen rapi dengan metadata pembuat/waktu.
- **Dipertahankan:** `useDebouncedValue` 300 ms, query params, `AbortController`, validasi batas, dan payload API.
- **Checklist isu ditutup:**
  - [ ] Seragamkan tinggi `Input`, `Select`, dan `Button` ke `40 px`.
  - [ ] Ganti warna hardcoded timestamp/kategori ke token semantik (`text-muted-foreground`, `Badge` semantik).
  - [ ] Pastikan empty state, search-empty state, dan error + `"Coba lagi"` tampil rapi di 360 px.

### 4.8 `/workspaces/[id]/documents/[docId]` — Editor Dokumen
- **Berkas disentuh:** `src/app/(dashboard)/workspaces/[id]/documents/[docId]/page.tsx`, `src/components/documents/DocumentEditor.tsx`
- **Tata letak:** Kontainer `max-w-3xl mx-auto px-4 py-8 space-y-6`. Baris atas tombol Kembali & Hapus (sesuai policy) → kartu editor (indikator status simpan, creator, waktu, input judul, pilih kategori, textarea isi + penghitung karakter, tombol Batal/Simpan).
- **Dipertahankan:** `getDocumentChanges`, batas karakter, refs anti-duplikasi, policy hapus, dan PATCH hanya field berubah.
- **Checklist isu ditutup:**
  - [ ] Penanda `"Belum disimpan"` memakai kontras aman (Light & Dark) dan teks ≥ 12 px.
  - [ ] Penghitung karakter memakai `font-mono tabular-nums text-xs`.
  - [ ] Tombol Kembali, Hapus, Batal, Simpan seragam tinggi `40 px` dan tidak bertabrakan di 360 px.

### 4.9 `/notifications`, `/settings`, `DashboardHeader`, dan Boundary Global
- **Berkas disentuh:**
  - `src/app/(dashboard)/notifications/page.tsx`, `src/app/(dashboard)/notifications/NotificationsClient.tsx`
  - `src/app/(dashboard)/settings/page.tsx`, `src/app/(dashboard)/settings/SettingsForm.tsx`
  - `src/components/layout/DashboardHeader.tsx`, `src/components/layout/LogoutButton.tsx`
  - Baru (presentasional): `src/app/loading.tsx`, `src/app/error.tsx`, `src/app/not-found.tsx`, `src/app/(dashboard)/loading.tsx`, `src/app/(dashboard)/error.tsx`
- **Tata letak:**
  - `/notifications`: `max-w-3xl mx-auto px-4 py-8`, header jumlah unread + `"Tandai semua dibaca"`, daftar item unread (`bg-primary/5 border-primary/20`) vs read (`bg-card`).
  - `/settings`: `max-w-2xl mx-auto px-4 py-8`, kartu form nama + Simpan, `Separator`, pilihan tema Light/Dark/System + keterangan.
  - `DashboardHeader`: header atas sticky (`border-b bg-card/80 backdrop-blur-sm`), logo + nav link utama (`Dashboard`, `Workspace`), tombol notifikasi + badge unread, menu/link Settings & Logout, rapi di 360 px.
  - Boundary global: halaman loading/error/not-found presentasional berbahasa Indonesia dengan tombol `"Coba lagi"` / `"Kembali ke Dashboard"`.
- **Dipertahankan:** `ThemeSync`, alur PATCH `/api/profile` sebelum `setTheme` & `savedTheme` di `SettingsForm`, serta perilaku notifikasi `task_*` (tanpa link jika tanpa `boardId`).
- **Checklist isu ditutup:**
  - [ ] Badge hitungan notifikasi di `DashboardHeader` mempertahankan kontras ≥ 4,5:1 (termasuk `dark:bg-red-700` atau token setara yang terukur).
  - [ ] Tanggal di `/notifications` mempertahankan kontras ≥ 4,5:1 (`text-muted-foreground` terkalibrasi, hindari `text-neutral-400`/`500` yang gagal di Light).
  - [ ] Seluruh tautan/tombol header memiliki target sentuh ≥ 40 px dan `aria-label` untuk tombol ikon-only.

---

## 5. Urutan dan Pembagian Agen (Tahap 1–10)

Aturan keras: **satu agen satu cakupan berkas**, tidak ada berkas dikerjakan oleh dua agen pada tahap yang sama.

| Tahap | Fokus | Agen | Cakupan Berkas |
|---|---|---|---|
| 1 | Token tema & komponen UI dasar | `agy` | `src/app/globals.css`, `src/components/ui/*` |
| 2 | Landing Page `/` | `opencode` | `src/app/page.tsx` |
| 3 | Halaman Auth (`/login`, `/register`) | `opencode` | `src/app/(auth)/login/page.tsx`, `src/app/(auth)/register/page.tsx` |
| 4 | Dashboard | `opencode` | `src/app/(dashboard)/dashboard/page.tsx`, `src/components/analytics/DashboardOverview.tsx`, `src/components/analytics/StatSummaryCards.tsx` |
| 5 | Daftar Workspace | `opencode` | `src/app/(dashboard)/workspaces/page.tsx` |
| 6 | Detail Workspace | `opencode` | `src/app/(dashboard)/workspaces/[id]/page.tsx`, `WorkspaceDetailClient.tsx`, `BoardList.tsx`, `WorkspaceAnalyticsPanel.tsx`, `TasksByColumnChart.tsx`, `ActivityFeed.tsx` |
| 7 | Board Kanban & Dialog Task | `opencode` | `src/app/(dashboard)/boards/[id]/page.tsx`, `BoardClient.tsx`, `TaskDialog.tsx`, `KanbanColumn.tsx`, `SortableTaskCard.tsx`, `TaskCard.tsx`, `TaskFilterBar.tsx`, `LabelManager.tsx`, `CommentSection.tsx`, `ExportReportButton.tsx` |
| 8 | Dokumen (Daftar & Editor) | `opencode` | `src/app/(dashboard)/workspaces/[id]/documents/page.tsx`, `src/app/(dashboard)/workspaces/[id]/documents/[docId]/page.tsx`, `DocumentList.tsx`, `DocumentEditor.tsx` |
| 9 | Notifikasi, Settings, Header, Boundary | `opencode` | `src/app/(dashboard)/notifications/*`, `src/app/(dashboard)/settings/*`, `src/components/layout/*`, `src/app/{loading,error,not-found}.tsx`, `src/app/(dashboard)/{loading,error}.tsx` |
| 10 | Audit akhir & verifikasi final | `agy` (audit) & `copilot` (verifikasi) | Read-only seluruh UI, periksa konsistensi & kontrak |

*Catatan:* `copilot` menjalankan verifikasi (kontras canvas, overflow 360 px, error console via Playwright, dan pengecekan `git status`/`diff --stat`) pada setiap tahap setelah `opencode` atau `agy` selesai.

---

## 6. Ketahanan dan Alih Tugas

- Apabila sebuah agen terkena batas pemakaian (*rate limit*) di tengah pekerjaan, agen lain boleh mengambil alih melalui skill `delegate` atau `orchestrate`.
- Agen pengganti **cukup membaca** `AGENTS.md` bagian `## Status Terkini (M8 UI)` dan dokumen `docs/ui/UI_PLAN.md` ini, dengan mematuhi cakupan berkas dan seluruh larangan yang sama persis.
- Setiap agen yang menyelesaikan satu tahap **WAJIB** memperbarui tabel pada bagian `## Status Terkini (M8 UI)` di `AGENTS.md` (centang tahap, isi berkas disentuh, langkah berikutnya, tanggal, dan nama agen).

---

## 7. Prosedur Verifikasi per Tahap

Setiap tahap dinyatakan selesai hanya jika seluruh langkah berikut lulus:

1. **Cek perubahan berkas & larangan logika:**
   - `git status --short`
   - `git --no-pager diff --stat`
   - Pastikan `diff --stat` **hanya** berisi berkas cakupan tahap tersebut.
   - Pastikan tidak ada baris baru berisi `fetch(`, `useState(`/`useEffect(` baru di berkas klien besar, handler event baru, atau impor dari `services`/`repositories`/`domain` di komponen presentasional baru.
2. **Cek build & test:**
   - `npm run lint` (0 error)
   - `npm test` (seluruh 659+ test lulus)
   - `npm run build` (sukses tanpa error TypeScript/Next.js)
3. **Cek browser (Playwright — `copilot`):**
   - **Kontras canvas:** ukur seluruh teks & elemen grafis pada mode Light dan Dark (≥ `4,5:1` teks kecil, ≥ `3:1` grafis/teks besar; pastikan nilai kontras sesi uji final tidak turun).
   - **Responsif 360 px:** cek `document.documentElement.scrollWidth <= window.innerWidth` pada seluruh rute tahap terkait.
   - **Console:** 0 console error & 0 uncaught pageerror.
   - **Aksesibilitas:** cek target sentuh ≥ 40 px, fokus keyboard terlihat, serta seluruh tombol ikon-only memiliki nama aksesibel.

---

## 8. Daftar Screenshot Akhir (Laporan Bab 2.2 & PPT)

Ambil screenshot setelah Tahap 10 lulus untuk seluruh kombinasi berikut (total 4 varian per halaman utama: Light Desktop, Dark Desktop, Light 360 px, Dark 360 px):

| No | Halaman / Tampilan | Light Desktop | Dark Desktop | Light 360 px | Dark 360 px |
|---|---|---|---|---|---|
| 1 | Landing `/` (Hero + Fitur) | [ ] | [ ] | [ ] | [ ] |
| 2 | Login `/login` | [ ] | [ ] | [ ] | [ ] |
| 3 | Register `/register` | [ ] | [ ] | [ ] | [ ] |
| 4 | Dashboard `/dashboard` | [ ] | [ ] | [ ] | [ ] |
| 5 | Daftar Workspace `/workspaces` | [ ] | [ ] | [ ] | [ ] |
| 6 | Detail Workspace `/workspaces/[id]` (Board + Analytics) | [ ] | [ ] | [ ] | [ ] |
| 7 | Board Kanban `/boards/[id]` | [ ] | [ ] | [ ] | [ ] |
| 8 | Dialog Detail Task (`TaskDialog`) | [ ] | [ ] | [ ] | [ ] |
| 9 | Daftar Dokumen `/workspaces/[id]/documents` | [ ] | [ ] | [ ] | [ ] |
| 10 | Editor Dokumen `/workspaces/[id]/documents/[docId]` | [ ] | [ ] | [ ] | [ ] |
| 11 | Notifikasi `/notifications` | [ ] | [ ] | [ ] | [ ] |
| 12 | Pengaturan `/settings` | [ ] | [ ] | [ ] | [ ] |

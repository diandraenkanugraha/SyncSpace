# SyncSpace

**One Space. Every Idea. Every Task.**

Aplikasi kolaborasi workspace dan manajemen Kanban untuk mahasiswa, kelompok proyek, dan tim kecil. Dibangun dengan Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, shadcn/ui, dan Supabase (PostgreSQL + Auth + RLS).

**Production:** [https://sync-space-qh7u.vercel.app](https://sync-space-qh7u.vercel.app)

---

## Fitur Utama

- **Autentikasi & Profil:** Registrasi, login, logout, dan pengaturan profil/tema (Light & Dark mode).
- **Workspace & Anggota:** Buat/kelola workspace, undang anggota, dan pengaturan hak akses berbasis peran (`owner`, `admin`, `member`).
- **Kanban Board & Task:** Manajemen board dan kolom, drag-and-drop task (`@dnd-kit`), prioritas, deadline, label, filter, dan ekspor laporan (CSV & Text).
- **Kolaborasi & Dokumen:** Komentar pada task, activity feed, notifikasi, serta editor dokumen kolaboratif per workspace.
- **Dashboard & Analitik:** Ringkasan statistik dan grafik progres task (`recharts`).

---

## Prasyarat

- Node.js LTS (versi 20+)
- npm (termasuk di Node.js)
- Akun Supabase (project sudah dibuat, `docs/schema.sql` sudah dijalankan di SQL Editor)
- Akun Vercel (untuk deploy, terhubung ke repo GitHub)

---

## Variabel Environment

Buat berkas `.env.local` di root proyek (gunakan `.env.example` sebagai template). **Jangan commit `.env.local`.**

| Variabel | Deskripsi |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL project Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Kunci publishable/anon Supabase (untuk client) |
| `SUPABASE_SERVICE_ROLE_KEY` | Kunci secret/service role Supabase (hanya server, **jangan** dikirim ke browser) |

---

## Cara Menjalankan Lokal

```bash
# Pasang dependensi
npm install

# Jalankan development server (Next.js)
npm run dev

# Buka http://localhost:3000
```

---

## Script Tersedia

| Script | Deskripsi |
|---|---|
| `npm run dev` | Jalankan Next.js dev server (port 3000) |
| `npm run build` | Build production (Next.js compile + type-check) |
| `npm run start` | Jalankan production server (setelah build) |
| `npm run lint` | Jalankan ESLint |
| `npm test` | Jalankan Vitest unit test |
| `npm run test:watch` | Jalankan Vitest watch mode |

---

## Struktur Proyek (Ringkas)

```text
src/
  app/                    # App Router: halaman UI & route handlers (Controller)
  controllers/            # Controller validasi & konversi Result -> HTTP
  services/               # Logika bisnis & pengecekan izin (PermissionPolicy)
  repositories/           # Query Supabase (RLS aktif) & interface repository
  domain/entities/        # Entitas OOP dengan state private & validasi
  components/             # Komponen UI (shadcn/ui, kanban, analytics, dokumen, dll.)
  lib/                    # Result<T>, helper, klien Supabase
tests/                    # Unit test Vitest
docs/                     # PRD, schema.sql, diagram (Class Diagram & ERD), UI plan
```

---

## Arsitektur & Konsep OOP

- **MVC + Layered:** `View` → `Controller` (`src/app/api/**/route.ts` & `src/controllers`) → `Service` → `Repository` → `Supabase`.
- **Encapsulation:** Entitas di `src/domain/entities` menyimpan state `private` dan memvalidasi perubahan melalui method.
- **Abstraction & Inheritance:** `SupabaseBaseRepository<T>` dan `PermissionPolicy` (`OwnerPolicy`, `AdminPolicy`, `MemberPolicy`).
- **Polymorphism:** `ReportExporter` (`CsvReportExporter`, `TextReportExporter`) dan `PermissionPolicy`.
- **Kontrak Seragam:** Semua Service mengembalikan `Result<T>` dengan pemetaan HTTP 400/401/403/404/409/500.

---

## Lisensi

Proyek UAS PBO — Kelompok 1, INF 3 A. Dibuat untuk tujuan akademik.

# SyncSpace

**One Space. Every Idea. Every Task.**

Aplikasi kolaborasi workspace dan manajemen Kanban untuk mahasiswa, kelompok proyek, dan tim kecil. Dibangun dengan Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, shadcn/ui, dan Supabase (PostgreSQL + Auth + RLS).

---

## Prasyarat

- Node.js LTS (versi 20+)
- npm (termasuk di Node.js)
- Akun Supabase (project sudah dibuat, `schema.sql` sudah dijalankan di SQL Editor)
- Akun Vercel (untuk deploy, sudah terhubung ke repo GitHub)

---

## Variabel Environment

Buat berkas `.env.local` di root proyek (sudah disediakan `.env.example` sebagai template). **Jangan commit `.env.local`.**

| Variabel | Deskripsi |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL project Supabase (publish) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Kunci publishable/anon Supabase (untuk client) |
| `SUPABASE_SERVICE_ROLE_KEY` | Kunci secret/service role Supabase (hanya server, **jangan** ke browser) |

> Catatan: PRD menggunakan nama `NEXT_PUBLIC_SUPABASE_ANON_KEY` (bukan PUBLISHABLE_KEY). Dua nama merujuk ke kunci yang sama di Supabase baru.

---

## Cara Menjalankan Lokal

```bash
# Pasang dependensi
npm install

# Jalankan development server (Next.js + Turbopack)
npm run dev

# Buka http://localhost:3000
```

Halaman utama akan menampilkan "SyncSpace" dengan tautan ke `/api/health` untuk memverifikasi koneksi Supabase.

---

## Script Tersedia

| Script | Deskripsi |
|---|---|
| `npm run dev` | Jalankan Next.js dev server (port 3000) |
| `npm run build` | Build production (Next.js compile + type-check) |
| `npm run start` | Jalankan production server (setelah build) |
| `npm run lint` | Jalankan ESLint |
| `npm test` | Jalankan Vitest unit test (mode CI) |
| `npm run test:watch` | Jalankan Vitest watch mode |

---

## Struktur Proyek (Ringkas)

```
src/
  app/                    # App Router: page, layout, route handlers (Controller)
    api/health/route.ts   # Health check endpoint (M0)
  lib/
    result.ts             # Result<T>, ErrorCode, helper (PRD 8.2)
    supabase/
      server.ts           # createClient() untuk Server Component/Route Handler
      health.ts           # checkSupabaseConnection() infrastruktur
  components/             # UI components (shadcn/ui + custom)
tests/
  unit/result.test.ts     # Unit test Result type
docs/
  PRD_SyncSpace.md        # Product Requirement Document (acuan tunggal)
  schema.sql              # Skema database (12 tabel, RLS, trigger)
AGENTS.md                 # Aturan AI agent (OpenCode)
```

---

## Arsitektur (Ringkas)

MVC + Layered (PRD Bagian 8):
- **View** → **Controller** (`src/app/api/**/route.ts`) → **Service** → **Repository** → **Supabase**
- Semua Service mengembalikan `Result<T>` (PRD 8.2)
- Hak akses di Service via `PermissionPolicy` (Polimorfisme), di UI via sembunyikan tombol, di DB via RLS (PRD Bagian 4)
- Entitas di `src/domain/entities` dengan state `private` + method validasi (Encapsulation)

---

## Verifikasi Cepat (M0)

```bash
npm run lint   # lint bersih
npm test       # unit test hijau
npm run build  # build production sukses
npm run dev    # buka http://localhost:3000/api/health -> JSON status
```

Respons `/api/health` sukses:
```json
{
  "ok": true,
  "data": {
    "app": "SyncSpace",
    "status": "ok",
    "supabase": "terhubung",
    "latencyMs": 42,
    "region": "sin1",
    "checkedAt": "2026-11-11T00:00:00.000Z"
  }
}
```

---

## Catatan M0 (Setup Milestone)

- Proyek Next.js, dependensi, env, Supabase project, GitHub, Vercel sudah terpasang.
- Health check membuktikan: URL & kunci valid, Data API aktif, tabel `profiles` ada, hak akses (RLS) terbentuk.
- **BELUM**: Auth (M1), middleware/proxy (M1), fitur aplikasi (M2–M7).

---

## Lisensi

Proyek UAS PBO - Kelompok 1, INF 3 A. Dibuat untuk tujuan akademik.
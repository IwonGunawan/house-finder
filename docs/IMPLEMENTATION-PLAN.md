# Implementation Plan

Urutan fase mengikuti [AGENTS.md](../AGENTS.md) section 11. Jangan masuk fase berikutnya
sebelum fase sebelumnya selesai dan tervalidasi.

## Status

| Phase | Isi                | Status  |
| ----- | ------------------ | ------- |
| 0     | Project foundation | Selesai |
| 1     | Search profile     | Belum   |
| 2     | Listing management | Belum   |
| 3     | Monitoring engine  | Belum   |
| 4     | Dashboard          | Belum   |
| 5     | VPS deployment     | Belum   |
| 6     | Source expansion   | Belum   |

## Phase 0 — Project Foundation (selesai)

- [x] Nx workspace (npm, TypeScript strict, tanpa Nx Cloud)
- [x] `apps/web`: Next.js + Tailwind CSS v4 + komponen UI dasar
- [x] `apps/api`: NestJS, validasi env (Zod), `GET /api/health`, `ScheduleModule`
- [x] Prisma 7 + SQLite (`prisma/`, `libs/database`), pragma WAL, single writer
- [x] Shared libraries: `shared-types` (berisi), `shared-utils`, `property-domain`,
      `source-adapters`, `monitoring-engine` (kerangka)
- [x] Batas modul lewat tag Nx dan lint (web tidak boleh meng-import database)
- [x] ESLint, Prettier, Jest (unit dan integration), `npm run check`
- [x] Docker: `deploy/Dockerfile`, `docker-compose.yml`, `nginx/nginx.conf` (HTTP)
- [x] Dokumentasi: PRD, Technical Design, Implementation Plan, kebijakan sumber

## Phase 1 — Search Profile

Lingkup: CRUD search profile, lokasi + radius, filter harga, filter properti,
keyword include/exclude, pilihan sumber, aktif/nonaktif.

- Model baru: `SearchProfile`, `Source`, `SearchProfileSource` (+ migration pertama).
- Kontrak Zod di `shared-types`; logika murni (misal jarak) ke `shared-utils`/`property-domain`.
- Belum ada dependensi baru yang diperkirakan. `class-validator` hanya bila Zod
  tidak cukup untuk DTO Nest.

## Phase 2 — Listing Management

Listing CRUD, capture URL manual, metadata manual, impor CSV, manajemen sumber
(status adapter), favorit, shortlist. Model: `Listing`, `Favorite`.

## Phase 3 — Monitoring Engine

Scheduler harian, ingest dari sumber sah, normalisasi, deteksi duplikasi,
first-seen, histori harga, klasifikasi. Model: `ListingObservation`,
`ListingPriceHistory`, `Notification`, `MonitoringRun`. Kode di
`monitoring-engine`, `property-domain`, `source-adapters`.

## Phase 4 — Dashboard

Overview, feed listing (card dan tabel), detail, search/filter/sort/pagination,
pusat notifikasi, peta. Dependensi baru: `leaflet` (+ `react-leaflet`).

## Phase 5 — VPS Deployment

Deployment Docker di VPS, HTTPS di Nginx, konfigurasi environment, validasi
scheduler harian, backup/restore SQLite (lihat Technical Design section 9),
health check, manajemen log.

**Autentikasi sederhana dikerjakan di fase ini** (AGENTS.md section 8 mewajibkannya tetapi
tidak menetapkan fasenya). Alasan: proteksi baru berarti saat aplikasi
terekspos ke internet lewat HTTPS; selama pengembangan lokal tidak diperlukan.
Opsi: satu password dari environment dengan guard global NestJS dan cookie
`httpOnly`, atau Nginx basic auth. **Syarat keras: aplikasi tidak boleh go-live
di VPS tanpa autentikasi.**

## Phase 6 — Source Expansion

Evaluasi izin integrasi tiap platform, implementasi adapter yang diizinkan,
email alert ingestion bila tersedia, peningkatan deteksi duplikasi, perbaikan
kualitas data.

## Validasi tiap fase

Sesuai AGENTS.md section 10: lint, typecheck, unit test, integration test, lalu lapor
perubahan file dan hasil uji.

```bash
npm run check          # lint + typecheck + test + build
npm run docker:up      # bila fase menyentuh runtime/deploy
```

# Implementation Plan

Urutan fase mengikuti [AGENTS.md](../AGENTS.md) section 11. Jangan masuk fase berikutnya
sebelum fase sebelumnya selesai dan tervalidasi.

## Status

| Phase | Isi                | Status  |
| ----- | ------------------ | ------- |
| 0     | Project foundation | Selesai |
| 1     | Search profile     | Selesai |
| 2     | Listing management | Selesai |
| 3     | Monitoring engine  | Selesai |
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

## Phase 1 — Search Profile (selesai)

Lingkup: CRUD search profile, lokasi + radius, filter harga, filter properti,
keyword include/exclude, pilihan sumber, aktif/nonaktif.

- [x] Model `SearchProfile`, `Source`, `SearchProfileSource` dan migration
      pertama, termasuk seed 7 sumber dengan status `PENDING_REVIEW`
- [x] Kontrak Zod di `shared-types` untuk create, update, respons, daftar sumber,
      dan error API
- [x] Aturan lintas-field di `property-domain` (pasangan koordinat, radius,
      rentang harga) dipakai API dan form web
- [x] Formatter Rupiah dan periode sewa di `shared-utils`
- [x] API: `GET /api/sources`, CRUD `/api/search-profiles`, pipe validasi Zod,
      penggantian sumber dalam transaksi
- [x] Web: `/profiles`, `/profiles/new`, `/profiles/:id/edit`, aksi aktif/hapus,
      navigasi
- [x] Unit dan integration test (migration asli di SQLite sementara)
- [x] Dokumentasi diperbarui

Tidak ada dependensi baru. `class-validator` tidak diperlukan.

Catatan: build dan run stack Docker untuk Phase 1 belum diverifikasi ulang
karena disk VM OrbStack penuh; lihat Technical Design section 12.

## Phase 2 — Listing Management (selesai)

Lingkup: listing CRUD, capture URL manual, metadata manual, impor CSV, manajemen
sumber (status adapter), favorit, shortlist. Model: `Listing`, `Favorite`.

- [x] Model `Listing`, `Favorite`, enum `ListingStatus` dan `ShortlistStatus`
      melalui migration baru; field yang tidak diketahui nullable
- [x] Kontrak Zod listing, favorit, impor CSV, dan update status sumber di
      `shared-types`
- [x] Normalisasi URL dan parser CSV tanpa dependency baru di library bersama
- [x] Deteksi duplikasi keyakinan tinggi: URL ternormalisasi dan
      `source + externalId`; pencocokan kemiripan ditunda ke Phase 3
- [x] API: CRUD `/api/listings`, impor parsial `/api/listings/import`, favorit
      dan shortlist, `PATCH /api/sources/:id`
- [x] Web: `/listings`, `/listings/new`, `/listings/:id`,
      `/listings/:id/edit`, `/listings/import`, `/sources`, pencarian dan filter
      dasar, navigasi
- [x] Unit dan integration test, termasuk migration asli pada SQLite sementara
- [x] Dokumentasi diperbarui

Tidak ada dependency baru. Parser CSV dan normalisasi URL memakai kode standar.
Impor tidak membuka URL dan tidak mengambil data dari platform.

## Phase 3 — Monitoring Engine (selesai)

Lingkup: scheduler harian, ingest dari sumber sah (manual dan CSV), normalisasi,
deteksi duplikasi, first-seen, histori harga, klasifikasi. Model:
`ListingObservation`, `ListingPriceHistory`, `Notification`, `MonitoringRun`.

- [x] Migration `add_monitoring_engine` dengan empat model, enum baru, dan
      backfill `INITIAL` untuk listing Phase 2 yang sudah punya harga
- [x] Aturan murni di `property-domain` (unit test): perubahan harga per satuan
      periode, klasifikasi listing, kecocokan profil pencarian, skor duplikat,
      jarak haversine, perubahan field informasi
- [x] Engine di `monitoring-engine`: recorder perubahan listing dan run harian
      per sumber dengan isolasi kegagalan
- [x] Setiap create, edit, impor CSV, dan verifikasi mencatat observasi,
      riwayat harga, dan notifikasi dalam satu transaksi
- [x] Scheduler `@Cron` setiap hari pukul 06:00 `Asia/Jakarta`; run manual
      lewat API; satu run aktif dalam satu waktu
- [x] Klasifikasi NEW, RECENT, OLD, UNKNOWN_AGE, NEWLY_DISCOVERED, dan status
      verifikasi; field `classification` ada di setiap listing
- [x] API: `POST /api/listings/:id/verify`, `GET /api/listings/:id/price-history`,
      `GET /api/listings/:id/duplicates`, `GET|PATCH /api/notifications`,
      `GET|POST /api/monitoring/runs`
- [x] Unit test property-domain, integration test engine di SQLite sementara
      (riwayat harga, verifikasi, duplikat, dedupe run, isolasi sumber, lock run,
      jadwal cron)
- [x] Dokumentasi diperbarui (Technical Design section 13)

Penyimpangan dari rencana awal: tidak ada adapter sumber baru di Phase 3. Belum
ada sumber yang izinkan integrasi otomatis, sehingga ingest tetap lewat input
manual dan CSV. Kontrak adapter ditetapkan di Phase 6 bersama sumber pertama.
`NOT_DETECTED` hanya bisa dicatat lewat verifikasi manual; tidak ada status
disewa otomatis.

Belum dikerjakan di fase ini: notifikasi di UI (Phase 4), filter `furnished`
(listing belum punya field itu), dan jadwal yang bisa diubah lewat environment
(Phase 5).

## Phase 4 — Dashboard

Overview, feed listing (card dan tabel), detail, search/filter/sort/pagination,
pusat notifikasi, peta. Dependensi baru: `leaflet` (+ `react-leaflet`).

## Phase 5 — VPS Deployment

Deployment Docker di VPS, HTTPS di Nginx, konfigurasi environment, validasi
scheduler harian, backup/restore SQLite (lihat Technical Design section 11),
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

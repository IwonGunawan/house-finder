# Personal House Finder

Aplikasi web single-user untuk memantau, mengorganisir, dan mengevaluasi listing
sewa rumah dari beberapa platform properti di Indonesia. Hanya untuk penggunaan
pribadi: tanpa langganan, tanpa pembayaran, tanpa layanan scraping pihak ketiga.

Instruksi proyek ada di [AGENTS.md](./AGENTS.md). Dokumentasi:
[PRD](./docs/PRD.md), [Technical Design](./docs/TECHNICAL-DESIGN.md),
[Implementation Plan](./docs/IMPLEMENTATION-PLAN.md), dan
[kebijakan sumber data](./docs/source-compliance.md).

## Status

Phase 0 (foundation) sampai Phase 3 (monitoring engine) selesai; lihat
[Implementation Plan](./docs/IMPLEMENTATION-PLAN.md).

## Struktur

```
apps/
  api/                 NestJS, satu-satunya penulis SQLite
  web/                 Next.js + Tailwind CSS
libs/
  shared-types/        Skema Zod dan tipe kontrak api <-> web
  shared-utils/        Fungsi murni bersama (format Rupiah, periode sewa)
  property-domain/     Aturan bisnis properti (validasi lintas-field)
  database/            PrismaService dan klien Prisma
  source-adapters/     Satu folder per platform sumber (kerangka)
  monitoring-engine/   Recorder perubahan dan run monitoring harian
prisma/                schema.prisma dan migrations
deploy/                Dockerfile, docker-compose.yml, nginx
docs/
```

`web` tidak boleh meng-import `database`; batas modul dipaksa oleh lint.

## Kebutuhan

- Node.js 24 (lihat `.nvmrc`). Nest 12 ESM-only, dan Jest-nya butuh Node >= 24.9.
- npm 11 (sudah termasuk Node 24).
- Docker (opsional, untuk menjalankan stack lengkap).

## Mulai cepat (development)

```bash
npm install
cp .env.example .env
npm run dev              # api di :3101, web di :3100
```

Buka http://localhost:3100. Halaman menampilkan status API dan database. Klien
Prisma ter-generate otomatis oleh Nx; `npm run db:generate` untuk menjalankannya
manual (misalnya agar editor mengenali tipenya).

Setelah `npm run dev`:

- http://localhost:3100/listings — tambah listing lewat URL/metadata manual,
  impor CSV, cari dan filter, lalu kelola favorit dan shortlist.
- http://localhost:3100/profiles — kelola profil pencarian: lokasi dan radius,
  rentang harga, spesifikasi rumah, keyword, dan sumber yang dipantau.
- http://localhost:3100/sources — lihat dan ubah status integrasi platform.
  Status katalog bukan izin; tidak ada scraping otomatis di Phase 2.

Monitoring harian berjalan pukul 06:00 WIB. Tanpa menunggu jadwal, jalankan
`POST /api/monitoring/runs`. Riwayat run: `GET /api/monitoring/runs`. Notifikasi
ada di `GET /api/notifications`; UI-nya masuk Phase 4.

Katalog 7 sumber resmi berasal dari migration dengan status `PENDING_REVIEW`.
Impor CSV maksimal 1 MB dan 500 baris data per proses; baris valid tetap
disimpan meskipun baris lain gagal.

## Menjalankan dengan Docker

```bash
npm run docker:up        # build image dan start: nginx, web, api (+ migrate sekali jalan)
```

Buka http://localhost:8088 (ubah port dengan `HTTP_PORT=9000 npm run docker:up`).
Hanya Nginx yang membuka port ke host; data SQLite ada di volume `phf-data`.

```bash
npm run docker:logs      # ikuti log
npm run docker:down      # stop (data tetap); tambahkan -v pada docker compose untuk menghapus volume
```

## Command

| Command                                                              | Fungsi                                 |
| -------------------------------------------------------------------- | -------------------------------------- |
| `npm run dev`                                                        | Jalankan api dan web bersamaan         |
| `npm run dev:api` / `dev:web`                                        | Jalankan salah satu                    |
| `npm run build`                                                      | Build semua project                    |
| `npm test`                                                           | Unit dan integration test (Jest)       |
| `npm run lint`                                                       | ESLint (termasuk batas modul)          |
| `npm run typecheck`                                                  | TypeScript strict                      |
| `npm run check`                                                      | lint + typecheck + test + build        |
| `npm run format` / `format:check`                                    | Prettier                               |
| `npm run db:generate`                                                | Generate Prisma Client                 |
| `npm run db:migrate`                                                 | Buat dan terapkan migration (dev)      |
| `npm run db:deploy`                                                  | Terapkan migration yang ada (produksi) |
| `npm run db:studio`                                                  | Prisma Studio                          |
| `npm run docker:up` / `docker:down` / `docker:logs` / `docker:build` | Stack Docker                           |

Gunakan `npx nx <target> <project>` untuk satu project, misalnya `npx nx test api`.
Jalankan semua command dari root repositori.

## Environment

Lihat [.env.example](./.env.example). Jangan commit `.env`. Jangan set `NODE_ENV`
di `.env` (Next.js melarangnya); di produksi, set lewat environment proses.

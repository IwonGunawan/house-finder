# Technical Design

Keputusan teknis yang tidak jelas dari kode saja. Perbarui dokumen ini saat
keputusan berubah.

## 1. Gambaran

```
Browser --HTTP--> Nginx (:8088 dev compose, :80/:443 VPS)
                    |-- /api/*  --> NestJS (:3101) --> Prisma --> SQLite (volume)
                    |                  `-- NestJS Schedule (job harian)
                    `-- /       --> Next.js (:3100)
```

Saat `npm run dev` tanpa Docker, tidak ada Nginx: Next.js meneruskan `/api/*`
ke NestJS lewat `rewrites()` (`apps/web/next.config.js`, variabel `API_URL`).

## 2. Struktur workspace

```
apps/
  api/                 NestJS. Satu-satunya proses yang menulis ke SQLite.
  web/                 Next.js (App Router) + Tailwind CSS v4.
libs/
  shared-types/        Skema Zod dan tipe kontrak api <-> web.
  shared-utils/        Fungsi murni bersama (kerangka, belum ada kode).
  property-domain/     Logika bisnis murni properti (kerangka).
  database/            PrismaService, DatabaseModule, klien Prisma hasil generate.
  source-adapters/     Satu folder per platform (kerangka).
  monitoring-engine/   Orkestrasi monitoring harian (kerangka).
prisma/                schema.prisma dan migrations/
deploy/                Dockerfile, docker-compose.yml, nginx/
docs/
```

Penyimpangan dari pohon di AGENTS.md section 6: `source-adapters` adalah **satu** lib Nx
berisi 7 folder (bukan 7 lib), karena tiap adapter nanti kecil dan boilerplate
lib Nx per adapter tidak sebanding. Lib `shared-types`, `shared-utils`,
`property-domain`, `source-adapters`, dan `monitoring-engine` belum berisi kode
dan tidak punya konfigurasi Jest sampai ada kode yang diuji.

### Batas modul (dipaksa oleh lint)

Tag Nx dan aturan `@nx/enforce-module-boundaries` ada di `eslint.config.mjs`.

| Sumber            | Boleh bergantung pada                           |
| ----------------- | ----------------------------------------------- |
| `web`             | `shared`, `domain`                              |
| `api`             | `shared`, `domain`, `data`, `adapter`, `engine` |
| `shared`          | `shared`                                        |
| `domain`          | `shared`, `domain`                              |
| `data` (database) | `shared`, `domain`, `data`                      |
| `adapter`         | `shared`, `domain`, `adapter`                   |
| `engine`          | semua lib di atas                               |

Aturan terpenting: **`web` tidak boleh meng-import `database`**. Itu menegakkan
single writer pada level lint. Ini sudah diuji: meng-import `@phf/database` dari
`web` membuat lint gagal.

### Cara lib dipakai

Mode "TS solution" Nx: lib dikonsumsi sebagai paket workspace lewat
`node_modules/@phf/*` dan `package.json` `exports`. Untuk app, yang dipakai
adalah hasil build lib (`dist`), sehingga target `build`/`test`/`typecheck`
memakai `dependsOn: ["^build"]`. Bila Nx melaporkan referensi TypeScript tidak
sinkron, jalankan `npx nx sync`.

## 3. SQLite: single writer

- Hanya proses `api` yang membuka file database. `web` tidak pernah meng-import
  Prisma (dipaksa lint) dan hanya berbicara lewat HTTP.
- Scheduler berjalan **di dalam** proses `api`, jadi job harian dan request HTTP
  memakai satu koneksi dan satu writer.
- Jangan menjalankan lebih dari satu instance `api` terhadap file yang sama.
- `PrismaService` menyalakan `journal_mode = WAL`, `synchronous = NORMAL`,
  `foreign_keys = ON` (SQLite mematikannya secara default), dan
  `busy_timeout = 5000`.
- Adapter `better-sqlite3` membuka **satu** koneksi per `$connect()` dan memakainya
  untuk semua query, sehingga pragma per-koneksi berlaku. Diverifikasi di
  container: proses API menahan satu file descriptor ke `phf.db`, dan header
  database berisi `journal_mode = wal`. File `-wal`/`-shm` baru muncul setelah
  query pertama.
- Container `migrate` berjalan **sebelum** `api` dan selesai (exit), jadi tidak
  ada dua writer bersamaan.

## 4. Prisma 7

- Versi dipin ke **7.10.1** (CLI `prisma`, `@prisma/client`, dan adapter harus
  sama persis). Tag `latest` di npm saat ini menunjuk ke rilis RC 8; jangan
  `npm i prisma@latest`.
- `prisma/schema.prisma` dan `prisma.config.ts` ada di root. URL database ada di
  `prisma.config.ts` (Prisma 7 tidak menaruhnya di schema), dan `dotenv`
  dimuat di sana karena Prisma 7 tidak memuat `.env` sendiri.
- Klien digenerate ke `libs/database/src/generated/prisma` (diabaikan git),
  format `esm` dengan `importFileExtension = "js"` karena lib bertipe `module`.
  Target Nx `prisma-generate` (di lib `database`) berjalan otomatis sebelum
  `build`, `typecheck`, dan `test`.
- `@nx/dependency-checks` mengecualikan `@prisma/client` dan `better-sqlite3`
  untuk lib `database`: yang pertama hanya di-import oleh kode hasil generate
  (diabaikan git, tak terlihat Nx), yang kedua dimuat oleh adapter saat runtime.
- Phase 0 sengaja belum punya model, jadi belum ada file migration. `migrate
deploy` tanpa migration selesai dengan sukses ("No pending migrations").
  Migration pertama dibuat bersama model di Phase 1.

## 5. Path `DATABASE_URL`

Prisma CLI dan driver runtime menafsirkan path relatif `file:` secara berbeda.
`resolveSqlitePath` (`libs/database/src/lib/sqlite-path.ts`) dipakai keduanya:
path relatif dihitung dari direktori tempat proses dijalankan (root repo untuk
command `npm run`). Di produksi dan Docker, pakai path absolut
(`file:/data/phf.db`).

## 6. Environment

- Env API divalidasi saat start dengan Zod (`apps/api/src/config/env.ts`);
  konfigurasi salah membuat proses gagal start dengan pesan jelas.
- `NODE_ENV` tidak boleh ada di `.env`: Nx memuat `.env` ke semua task dan
  `next build` gagal bila `NODE_ENV=development`.
- `ConfigModule.forRoot()` memvalidasi `process.env` saat file modul di-import.
  Test integrasi yang butuh `DATABASE_URL` khusus harus meng-import `AppModule`
  secara dinamis setelah env di-set (lihat `app.module.integration.spec.ts`).

## 7. Frontend

Next.js App Router, Tailwind CSS v4 (`@tailwindcss/postcss`, tanpa
`tailwind.config`). Komponen UI reusable ada di `apps/web/src/components/ui`.
Validasi respons API memakai skema Zod dari `shared-types`.

## 8. Docker

Build context adalah root repo; `deploy/Dockerfile` punya target `api`, `web`,
dan `migrate`.

- **Base Debian slim (glibc), bukan Alpine**, supaya binary native
  `better-sqlite3` cocok. Toolchain (python3, make, g++) hanya ada di stage
  build dan tidak masuk image runtime.
- **api**: Nest dibuild webpack dengan semua dependensi _external_, jadi image
  memakai output `nx prune api` (`package.json`, lockfile, `workspace_modules`)
  lalu `npm ci --omit=dev`. Berjalan sebagai user `node`.
- **web**: Next.js `output: 'standalone'` dengan `outputFileTracingRoot` di root
  repo. Berjalan sebagai user `node`.
- **migrate**: satu kali jalan, memakai CLI `prisma` (dev dependency) sehingga CLI
  tidak ikut ke image runtime `api`.
- Volume `phf-data` di `/data`. Hanya `nginx` yang mempublikasikan port ke host
  (default `8088`, ubah lewat `HTTP_PORT`); `api` dan `web` hanya terlihat di
  jaringan Compose, dan database tidak pernah terekspos.
- Nginx di Phase 0 hanya HTTP. HTTPS ditambahkan di Phase 5.
- Healthcheck `api` (`/api/health`) dan `web` (`/`) ada di Compose; `nginx`
  menunggu keduanya sehat.

Diverifikasi: build ketiga image, `compose up` dari volume kosong, akses lewat
Nginx (`/` dan `/api/health`), header keamanan, proses non-root, dan data SQLite
bertahan setelah `down`/`up`.

## 9. Backup SQLite (dikerjakan di Phase 5)

Jangan menyalin `phf.db` mentah saat API berjalan (mode WAL punya file `-wal`
dan `-shm`). Pakai online backup API `better-sqlite3` (`db.backup()`) atau
`VACUUM INTO`, dijalankan sebagai job terjadwal dengan retensi, ditambah prosedur
restore yang diuji. CLI `sqlite3` tidak ada di image slim.

## 10. Risiko dan catatan

- `npm audit` melaporkan 3 temuan high pada rantai `prisma -> @prisma/config ->
effect` (ReDoS di `Schema.TemplateLiteral`). Itu hanya CLI build-time, tidak
  ikut image runtime `api`. Perbaikan otomatis (`--force`) akan menurunkan Prisma
  ke 6.12, jadi tidak diterapkan; pantau rilis Prisma 7 berikutnya.
- Nest 12 hanya ESM; Jest-nya butuh Node >= 24.9 dengan
  `--experimental-vm-modules` (diatur pada target `test` project terkait).
- Peer-dependency `eslint-config-next` masih menyatakan ESLint <= 9 sedangkan
  workspace memakai ESLint 10; hanya warning instalasi, lint berjalan.
- Template `create-nx-workspace` membawa banyak file konfigurasi agent AI dan
  workflow CI; sengaja tidak disalin. Nx Cloud dimatikan (`neverConnectToCloud`).

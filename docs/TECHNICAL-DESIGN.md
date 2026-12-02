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
  shared-utils/        Fungsi murni bersama (format Rupiah, label periode sewa).
  property-domain/     Aturan bisnis murni properti (validasi lintas-field).
  database/            PrismaService, DatabaseModule, klien Prisma hasil generate.
  source-adapters/     Satu folder per platform (kerangka; belum ada adapter).
  monitoring-engine/   Recorder perubahan listing dan run monitoring harian.
prisma/                schema.prisma dan migrations/
deploy/                Dockerfile, docker-compose.yml, nginx/
docs/
```

Penyimpangan dari pohon di AGENTS.md section 6: `source-adapters` adalah **satu** lib Nx
berisi 7 folder (bukan 7 lib), karena tiap adapter nanti kecil dan boilerplate
lib Nx per adapter tidak sebanding. Lib `source-adapters` belum berisi kode.
`monitoring-engine` berisi kode sejak Phase 3; pengujiannya dilakukan lewat
integration test di `apps/api` karena engine memakai SQLite nyata dan scheduler.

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
- Migration pertama (`prisma/migrations/20261201152040_init_search_profiles`)
  membuat `Source`, `SearchProfile`, dan `SearchProfileSource`, lalu mengisi
  katalog `Source` (7 baris, semuanya `PENDING_REVIEW`). Seed ditulis sebagai SQL
  di file migration agar `migrate deploy` di container menghasilkan database yang
  sama tanpa langkah tambahan. Jangan mengedit migration yang sudah diterapkan;
  perubahan schema berikutnya memakai migration baru.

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

Desain memakai token warna semantik di `apps/web/src/app/global.css`
(`@theme inline` + CSS variables untuk mode terang/gelap). Tidak ada font
eksternal; body memakai system font stack. Primitif bersama: `buttonClass`,
`Badge`, `Alert`, dan ikon SVG inline. Header sticky dan navigasi aktif adalah
komponen layout client; halaman tetap server component. Tata letak responsif:
grid kartu profil dua kolom di layar lebar dan satu kolom di ponsel, statistik
tetap tiga kolom ringkas di ponsel.

Halaman yang ada setelah Phase 2:

- `/` — status API dan database.
- `/listings` — daftar listing, statistik ringkas, pencarian, filter, dan
  sorting di sisi klien; data dimuat oleh server component `force-dynamic`.
- `/listings/new` — form listing baru.
- `/listings/:id` — detail listing, URL asli, spesifikasi, panel favorit dan
  shortlist; ID yang tidak ada menjadi halaman 404.
- `/listings/:id/edit` — form edit listing.
- `/listings/import` — impor CSV dari berkas atau teks; hasil per baris.
- `/profiles` — daftar profil pencarian.
- `/profiles/new` — form profil baru.
- `/profiles/:id/edit` — form edit profil.
- `/sources` — status integrasi tiap platform.

Halaman server memanggil API lewat `API_URL` (default `http://localhost:3101`)
karena kode server tidak bisa memakai URL relatif. Form dan aksi hapus/aktif
berjalan di browser dan memakai path relatif `/api/*`: di development
diteruskan oleh `rewrites()` Next.js, di Docker diteruskan oleh Nginx. Di
Compose, `web` mendapat `API_URL=http://api:3101` (bukan `localhost`, yang akan
menunjuk container web sendiri).

Form memvalidasi dua lapis dengan aturan yang sama seperti API: bentuk field
oleh Zod (`shared-types`), lalu kombinasi lintas-field oleh library
`property-domain`. Profil memakai `validateSearchProfileCombination`; listing
memakai `validateListingCombination` (judul atau URL, pasangan koordinat). Saat
edit, field yang tidak diubah diisi dari data tersimpan sebelum aturan
kombinasi dijalankan, sehingga PATCH parsial dinilai terhadap hasil akhirnya.
Respons error API (`{ message, issues: [{ path, message }] }`) ditampilkan apa
adanya di form.

## 8. Search profile (Phase 1)

Endpoint:

| Method | Path                       | Keterangan                        |
| ------ | -------------------------- | --------------------------------- |
| GET    | `/api/sources`             | Katalog sumber (seed migration)   |
| GET    | `/api/search-profiles`     | Daftar profil, terbaru lebih dulu |
| POST   | `/api/search-profiles`     | Buat profil                       |
| GET    | `/api/search-profiles/:id` | Detail profil                     |
| PATCH  | `/api/search-profiles/:id` | Ubah sebagian field               |
| DELETE | `/api/search-profiles/:id` | Hapus profil (204)                |

Keputusan:

- Semua input divalidasi `ZodValidationPipe`; kegagalan menjawab 400 dengan
  `issues` yang sama bentuknya dengan error form web.
- PATCH menerima `null` untuk mengosongkan field opsional. Field yang tidak
  dikirim tidak berubah. Aturan lintas-field divalidasi terhadap gabungan patch
  dan data tersimpan, dan tidak ada yang ditulis bila gagal.
- `sourceCodes` di-resolve ke katalog `Source`; kode asing menjawab 400. Saat
  update, tautan sumber diganti di dalam satu transaksi (delete lalu create).
- `latitude`/`longitude` disimpan nullable tetapi harus diisi bersama; `radiusKm`
  hanya boleh ada bila keduanya terisi; `priceMin <= priceMax`. Aturan ini ada
  di `property-domain`, bukan di schema per-field, karena dipakai API dan web.
- Keyword (`includeKeywords`, `excludeKeywords`) disimpan sebagai `Json` di
  SQLite. Mapper mengembalikan `[]` bila nilainya bukan array dan membuang item
  non-string, sehingga data lama tidak bisa merusak respons.
- Harga memakai `Int` 32-bit; batas atas yang diterima adalah
  `2_000_000_000` (`MAX_AMOUNT` di `shared-types`), cukup untuk sewa tahunan.
- ID adalah cuid; validasi parameter memakai panjang 8–60 karakter, bukan format
  cuid yang kaku, agar tidak rapuh terhadap perubahan generator.

## 9. Listing management (Phase 2)

Model dan enum:

- `Listing`: sumber, `externalId`, `url`, `urlNormalized`, judul, deskripsi,
  harga, periode sewa, lokasi, koordinat, kamar, luas, `listedAt`,
  `firstSeenAt`, `lastVerifiedAt`, `status`.
- `Favorite`: satu per listing (`listingId` unik), catatan, dan
  `shortlistStatus` (NEW sampai RENTED_BY_ME).
- Enum `ListingStatus`: `ACTIVE`, `NOT_DETECTED`, `REMOVED`, `EXPIRED`.
- `firstSeenAt` diisi otomatis saat listing disimpan. `lastVerifiedAt` dan
  `status` tetap `null` sampai ada verifikasi; input manual tidak dianggap
  terverifikasi.

Kebijakan data: semua field yang tidak diketahui nullable dan dikirim sebagai
`null`, bukan string kosong atau nilai tebakan. Form web mengosongkan input
menjadi `null`. Judul boleh kosong bila URL diisi; keduanya tidak boleh kosong.

Endpoint:

| Method | Path                         | Keterangan                                   |
| ------ | ---------------------------- | -------------------------------------------- |
| GET    | `/api/listings`              | Daftar listing, terbaru ditemukan lebih dulu |
| POST   | `/api/listings`              | Buat listing manual                          |
| GET    | `/api/listings/:id`          | Detail listing                               |
| PATCH  | `/api/listings/:id`          | Ubah sebagian field                          |
| DELETE | `/api/listings/:id`          | Hapus listing dan favoritnya (204)           |
| POST   | `/api/listings/import`       | Impor CSV, hasil parsial per baris           |
| PUT    | `/api/listings/:id/favorite` | Buat atau ubah favorit dan shortlist         |
| DELETE | `/api/listings/:id/favorite` | Hapus favorit (204)                          |
| PATCH  | `/api/sources/:id`           | Ubah status integrasi sumber                 |

Deteksi duplikasi Phase 2 sengaja hanya memakai keyakinan tinggi:

- `urlNormalized` unik. Normalisasi menurunkan host, menghapus fragment dan
  parameter tracking (`utm_*`, `fbclid`, dan sejenisnya), mengurutkan query,
  serta menghapus trailing slash. URL tidak pernah di-fetch.
- Pasangan `sourceId + externalId` unik bila `externalId` diisi.
- Kemiripan judul, lokasi, harga, dan spesifikasi belum dipakai untuk
  menggabungkan listing; itu bagian Phase 3 agar tidak salah gabung.

Impor CSV:

- Parser ada di `shared-utils` (RFC 4180 sederhana: kutip, escape kutip, newline
  di dalam field, CRLF, BOM). Tidak ada dependency baru.
- Header case-insensitive dan menerima nama Inggris/Indonesia, misalnya
  `source`/`sumber`, `title`/`judul`, `price`/`harga`, `rentPeriod`/`periode
sewa`.
- Kolom wajib: `source` dan salah satu `title` atau `url`. Nilai `source` boleh
  kode atau nama platform dari katalog.
- Batas satu impor: 1 MB dan 500 baris data. Baris valid tetap disimpan; baris
  gagal dilaporkan dengan nomor baris. Duplikat dihitung sebagai `skipped`.
- Tanggal menerima `YYYY-MM-DD` atau ISO 8601 lengkap dan disimpan UTC. Angka
  menerima titik ribuan. Status hanya nilai enum yang dikenal.

Status integrasi sumber adalah metadata katalog, bukan izin. Mengubahnya ke
`AVAILABLE` tidak menambahkan jalur otomatis; adapter tetap harus lolos
peninjauan izin di Phase 6. Phase 2 tidak menambahkan scraping, fetch URL,
login, atau pemanggilan API platform.

## 13. Monitoring engine (Phase 3)

Model dan enum (migration `add_monitoring_engine`):

- `ListingObservation`: satu catatan per kejadian data (`origin`: `MANUAL_ENTRY`,
  `CSV_IMPORT`, `MANUAL_EDIT`, `MANUAL_VERIFICATION`) dengan `result` hanya untuk
  verifikasi (`FOUND`, `NOT_FOUND`, `REMOVED`, `EXPIRED`).
- `ListingPriceHistory`: timeline harga. `changeType`: `INITIAL`, `DECREASE`,
  `INCREASE`, `PERIOD_CHANGE`, `UNAVAILABLE`, `AVAILABLE`. Migration mengisi
  `INITIAL` untuk listing lama yang sudah punya harga.
- `Notification`: `type` sesuai AGENTS 5.10 plus `POSSIBLE_DUPLICATE`. `readAt`
  null berarti belum dibaca. Dihapus bersama listing terkait.
- `MonitoringRun`: `trigger` (`SCHEDULED`, `MANUAL`), `status` (`RUNNING`,
  `SUCCEEDED`, `PARTIAL`, `FAILED`), jumlah listing diperiksa, jumlah baru
  ditemukan, jumlah notifikasi, dan `errors` per sumber.

Ingest tanpa adapter otomatis:

- Create, edit, impor CSV, dan verifikasi memanggil `ListingChangeRecorder` di
  dalam transaksi yang sama dengan penulisan listing. Riwayat harga, observasi,
  dan notifikasi ikut commit atau rollback bersama listing.
- Listing baru tidak menghasilkan notifikasi perubahan; notifikasi `LISTING_FOUND`
  dibuat oleh run harian.
- Notifikasi perubahan hanya dibuat bila listing cocok dengan minimal satu profil
  aktif. Riwayat tetap dicatat walau tidak cocok.

Aturan harga (`property-domain/listing-price`):

- Harga hanya dibandingkan dalam periode yang sama. Perubahan periode dicatat
  `PERIOD_CHANGE` tanpa arah (turun atau naik), karena satuannya berbeda.
- Konversi untuk pencocokan profil: tahunan dibagi 12, bulanan dikali 12, ke
  periode profil. Harga atau periode yang kosong tidak dihitung.

Aturan klasifikasi (`property-domain/listing-classification`, dihitung saat
dibaca, tidak disimpan):

- `age` dari `listedAt` dalam hari penuh: 0–7 `NEW`, 8–30 `RECENT`, lebih dari 30
  `OLD`. Tanpa `listedAt` hasilnya `UNKNOWN_AGE`; tanggal first-seen tidak dipakai
  sebagai pengganti.
- `newlyDiscovered`: `firstSeenAt` dalam 24 jam terakhir. Ini berbeda dari `NEW`
  (tanggal publikasi).
- `needsVerification`: belum pernah diverifikasi atau verifikasi terakhir lebih
  dari 7 hari lalu. Status `REMOVED` dan `EXPIRED` tidak pernah perlu verifikasi.
- `NOT_DETECTED` hanya lahir dari verifikasi `NOT_FOUND`. Tidak ada status
  disewa otomatis.

Kecocokan profil (`property-domain/search-profile-match`):

- Sumber kosong berarti semua sumber. Radius membutuhkan koordinat listing; listing
  tanpa koordinat tidak cocok dengan profil yang punya radius.
- Field listing yang kosong tidak menggugurkan kecocokan, kecuali yang di atas.
  Ketiadaan data bukan bukti tidak cocok.
- Kata kunci: `includeKeywords` cukup satu yang cocok bila listing punya teks;
  `excludeKeywords` menggugurkan bila ada yang cocok. Pencocokan case-insensitive.
- `furnished` belum dievaluasi karena listing belum punya field itu.

Deteksi duplikat (`property-domain/duplicate-detection`):

- Hanya flag, tidak pernah merge. Tanpa bukti lokasi (koordinat dalam 200 m atau
  nama lokasi sama), hasilnya selalu tidak ada flag.
- Skor: koordinat dekat +2, lokasi sama +1, judul mirip (Jaccard token ≥ 0,5) +2,
  harga per bulan sama +2, tiap spesifikasi sama +1 (kamar tidur, kamar mandi,
  luas tanah, luas bangunan). `HIGH` bila judul mirip dan skor ≥ 7; `MEDIUM` bila
  skor ≥ 5.
- Run harian memeriksa listing yang baru ditemukan dan cocok profil terhadap semua
  listing lain. Satu pasang hanya dicatat sekali.

Run harian (`monitoring-engine/monitoring-engine`):

- Tiap sumber dengan status bukan `DISABLED` diproses dalam transaksinya sendiri.
  Kegagalan satu sumber di-rollback, dicatat di `errors`, dan membuat notifikasi
  `SOURCE_ERROR`. Sumber lain tetap diproses. Status run: `PARTIAL` bila sebagian
  gagal, `FAILED` bila semua gagal atau run gagal sebelum selesai.
- Satu run aktif per proses. Run kedua menjawab 409 (`ConflictException`).
- Run sukses membuat `MONITORING_SUCCEEDED`. Listing yang belum diverifikasi dan
  cocok profil mendapat `VERIFICATION_NEEDED` sekali; notifikasi berikutnya baru
  muncul setelah listing diverifikasi ulang dan menjadi stale lagi.
- Scheduler: `@Cron('0 6 * * *', { timeZone: 'Asia/Jakarta' })` di
  `apps/api/src/monitoring`. Jadwal masih konstanta di kode; dibuat bisa diatur
  lewat environment di Phase 5.

Endpoint:

| Method | Path                              | Keterangan                                            |
| ------ | --------------------------------- | ----------------------------------------------------- |
| POST   | `/api/listings/:id/verify`        | Verifikasi manual `{ result }`, default `FOUND`       |
| GET    | `/api/listings/:id/price-history` | Timeline harga, terlama lebih dulu                    |
| GET    | `/api/listings/:id/duplicates`    | Kandidat duplikat `HIGH` lalu `MEDIUM`, tanpa merge   |
| GET    | `/api/notifications`              | 100 notifikasi terbaru                                |
| PATCH  | `/api/notifications/:id`          | `{ read: boolean }`, set atau kosongkan `readAt`      |
| GET    | `/api/monitoring/runs`            | 20 run terbaru                                        |
| POST   | `/api/monitoring/runs`            | Jalankan monitoring sekarang (201), 409 bila berjalan |

Respons listing menyertakan `classification` (`age`, `newlyDiscovered`,
`verification`, `needsVerification`). Field ini tidak disimpan di database.

Batasan yang sengaja diterima:

- Perubahan informasi (judul, lokasi, kamar, luas) hanya terdeteksi saat edit
  manual, karena belum ada sumber otomatis. Notifikasinya `LISTING_UPDATED`.
- Tidak ada SMTP, Telegram, atau layanan eksternal; notifikasi hanya di database.
- Semua perbandingan adalah perkiraan. Jarak haversine bukan jarak tempuh.

## 10. Docker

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

## 11. Backup SQLite (dikerjakan di Phase 5)

Jangan menyalin `phf.db` mentah saat API berjalan (mode WAL punya file `-wal`
dan `-shm`). Pakai online backup API `better-sqlite3` (`db.backup()`) atau
`VACUUM INTO`, dijalankan sebagai job terjadwal dengan retensi, ditambah prosedur
restore yang diuji. CLI `sqlite3` tidak ada di image slim.

## 12. Risiko dan catatan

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
- Build dan jalankan stack Docker untuk Phase 1 **belum diverifikasi ulang**:
  disk VM OrbStack penuh (~99%). Phase 0 sudah diverifikasi. Perubahan Phase 1
  pada Docker hanya `API_URL=http://api:3101` dan `depends_on` web → api; jalankan
  `npm run docker:up` setelah ruang disk tersedia.

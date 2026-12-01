# AGENTS.md — Personal House Rental Finder

## 1. Peran dan Tanggung Jawab

Kamu bertindak sebagai Lead Software Engineer yang bertanggung jawab merancang, mengembangkan, menguji, dan mendokumentasikan aplikasi Personal House Rental Finder.

Bekerjalah secara bertahap dengan memperhatikan kualitas kode, kemudahan pemeliharaan, efisiensi resource, dan kesederhanaan arsitektur.

Jangan terburu-buru mengimplementasikan seluruh fitur sekaligus.

## 2. Tujuan Project

Membangun aplikasi web personal untuk membantu pengguna mencari, menyimpan, dan memonitor informasi rumah yang disewakan dari berbagai platform properti di Indonesia.

Tujuan utama aplikasi:

- Mengurangi kebutuhan membuka banyak platform properti setiap hari.
- Mengumpulkan informasi listing dalam satu dashboard.
- Memfilter rumah berdasarkan lokasi, radius, dan harga.
- Mendeteksi listing yang baru ditemukan.
- Membedakan listing baru dipublikasikan dengan listing lama yang baru ditemukan aplikasi.
- Memonitor perubahan harga.
- Menyimpan histori listing.
- Menampilkan informasi rumah yang masih relevan dengan kebutuhan pengguna.

### Karakteristik Project

Aplikasi ini hanya digunakan untuk kebutuhan pribadi.

Ketentuan:

- Tidak memiliki tujuan komersial.
- Tidak membutuhkan sistem subscription.
- Tidak membutuhkan payment gateway.
- Tidak membutuhkan multi-user.
- Tidak membutuhkan sistem role dan permission yang kompleks.
- Tidak memiliki budget untuk layanan API berbayar.
- Tidak menggunakan layanan scraping komersial.
- Tidak membutuhkan kerja sama dengan pihak ketiga.

Prioritaskan solusi gratis, sederhana, dan dapat dijalankan secara mandiri.

## 3. Teknologi yang Digunakan

Gunakan teknologi berikut:

### Monorepo

- Nx Monorepo.
- TypeScript.

### Frontend

- Next.js.
- Responsive Web Application.
- Tailwind CSS.
- Komponen UI yang reusable.

### Backend

- NestJS.
- REST API.
- Modular architecture.

### Database

- SQLite.
- Prisma ORM.

### Background Processing

- NestJS Schedule.
- Cron job untuk monitoring setiap 24 jam.

### Validation

- Zod untuk validasi schema yang digunakan bersama.
- class-validator jika diperlukan untuk DTO NestJS.

### Map

- Leaflet.
- OpenStreetMap.
- Tidak menggunakan layanan peta berbayar.

### Testing

- Jest.
- Unit testing.
- Integration testing.

### Deployment

- Docker.
- Docker Compose.
- Nginx.
- VPS pribadi.

Jangan menambahkan dependency yang tidak benar-benar diperlukan.

## 4. Platform Sumber Listing

Target platform:

1. Rumah123
2. Pinhome
3. OLX
4. 99.co
5. Lamudi
6. Rumah.com
7. Dot Property

Setiap platform harus memiliki Source Adapter tersendiri.

### Ketentuan Integrasi

WAJIB memperhatikan ketentuan berikut:

1. Jangan melakukan scraping yang bertentangan dengan Terms of Service platform.
2. Jangan melakukan bypass CAPTCHA.
3. Jangan melakukan bypass anti-bot protection.
4. Jangan melakukan automated login tanpa izin.
5. Jangan mengakses endpoint internal yang tidak diperuntukkan bagi publik.
6. Jangan menggunakan API berbayar.
7. Jangan menggunakan layanan scraping komersial.

Metode pengambilan data yang diperbolehkan:

- Official API atau public data feed yang penggunaannya diizinkan.
- Email alert resmi yang dapat diakses secara sah.
- Input URL listing secara manual.
- Input metadata listing secara manual.
- Import CSV yang disediakan pengguna.

Jika sebuah platform tidak mendukung integrasi otomatis yang diizinkan, gunakan Manual Adapter.

Jangan memaksakan automated integration pada platform yang tidak mengizinkannya.

Setiap adapter harus mempunyai status integrasi yang jelas:

- AVAILABLE
- PENDING_REVIEW
- MANUAL_ONLY
- DISABLED

## 5. Fitur Utama

### 5.1 Search Profile Management

Pengguna dapat membuat beberapa profil pencarian rumah.

Setiap profil memiliki konfigurasi:

Lokasi:

- Nama lokasi.
- Latitude.
- Longitude.
- Radius pencarian dalam kilometer.

Harga:

- Harga minimum.
- Harga maksimum.
- Periode sewa: bulanan atau tahunan.

Spesifikasi rumah:

- Jumlah kamar tidur.
- Jumlah kamar mandi.
- Luas tanah minimum.
- Luas bangunan minimum.
- Furnished atau unfurnished.

Keyword:

- Include keywords.
- Exclude keywords.

Sumber:

- Pilihan platform yang ingin dimonitor.

Pengguna dapat mengaktifkan, menonaktifkan, mengedit, dan menghapus profil pencarian.

### 5.2 Listing Management

Pengguna dapat menyimpan listing melalui:

- Input URL secara manual.
- Input metadata secara manual.
- Import CSV.

Informasi listing:

- Judul.
- Deskripsi.
- Harga.
- Periode sewa.
- Lokasi.
- Koordinat jika tersedia.
- Jumlah kamar tidur.
- Jumlah kamar mandi.
- Luas tanah.
- Luas bangunan.
- Platform sumber.
- URL listing asli.
- Tanggal publikasi jika tersedia.
- Tanggal pertama ditemukan.
- Tanggal terakhir diverifikasi.
- Status listing.

Data yang tidak tersedia harus menggunakan null.

Jangan mengisi data dengan asumsi atau informasi yang tidak diketahui.

### 5.3 Listing Monitoring

Buat Monitoring Engine yang berjalan setiap 24 jam.

Tanggung jawab:

1. Memuat seluruh search profile yang aktif.
2. Memproses data dari sumber yang diizinkan.
3. Memproses data listing yang diimpor.
4. Melakukan normalisasi data.
5. Mendeteksi duplikasi.
6. Membandingkan perubahan listing.
7. Menyimpan histori harga.
8. Menghasilkan notifikasi dashboard.
9. Menyimpan log proses monitoring.

Kegagalan satu source adapter tidak boleh menghentikan seluruh proses monitoring.

### 5.4 Listing Classification

Bedakan kategori berikut:

- NEW: Listing yang dipublikasikan dalam 7 hari terakhir, jika tanggal publikasi tersedia.
- RECENT: Listing yang dipublikasikan dalam 8–30 hari terakhir.
- OLD: Listing yang dipublikasikan lebih dari 30 hari.
- NEWLY_DISCOVERED: Listing yang baru pertama kali ditemukan aplikasi.
- UNKNOWN_AGE: Tanggal publikasi tidak tersedia.
- ACTIVE: Listing masih berhasil diverifikasi.
- NOT_DETECTED: Listing tidak ditemukan dalam proses verifikasi terakhir.
- REMOVED: Sumber secara eksplisit menyatakan listing dihapus.
- EXPIRED: Sumber secara eksplisit menyatakan listing kedaluwarsa.

Jangan menyamakan NEWLY_DISCOVERED dengan NEW.

Jangan menganggap listing yang tidak ditemukan otomatis sudah disewa.

### 5.5 Price Change Detection

Simpan histori harga setiap listing.

Deteksi:

- Penurunan harga.
- Kenaikan harga.
- Perubahan periode sewa.
- Harga tidak lagi tersedia.

Tampilkan perubahan harga dalam bentuk timeline.

Pastikan perbandingan dilakukan pada satuan periode yang sesuai.

### 5.6 Duplicate Detection

Identifikasi listing yang kemungkinan berasal dari properti yang sama.

Gunakan:

- URL sumber.
- External ID.
- Kesamaan lokasi.
- Kesamaan harga.
- Kesamaan judul.
- Kesamaan spesifikasi rumah.

Jangan menggabungkan listing secara otomatis jika tingkat keyakinannya rendah.

### 5.7 Favorites dan Shortlist

Pengguna dapat:

- Menandai listing sebagai favorit.
- Menambahkan catatan.
- Mengubah status pencarian.

Status shortlist:

- NEW
- INTERESTED
- CONTACTED
- SURVEY_SCHEDULED
- VISITED
- NEGOTIATING
- REJECTED
- RENTED_BY_ME

### 5.8 Dashboard

Buat dashboard yang menampilkan:

- Total listing.
- Listing baru ditemukan.
- Listing terbaru dipublikasikan.
- Listing lama.
- Listing favorit.
- Listing mengalami penurunan harga.
- Listing yang membutuhkan verifikasi.

Sediakan:

- Listing card.
- Listing table.
- Search.
- Filter.
- Sorting.
- Pagination.
- Listing detail.
- Map view.
- Notification center.

### 5.9 Map View

Gunakan Leaflet dan OpenStreetMap.

Tampilkan:

- Lokasi acuan pencarian.
- Lingkaran radius pencarian.
- Pin lokasi rumah.
- Harga rumah.
- Estimasi jarak dari lokasi acuan.

Jangan menampilkan koordinat perkiraan sebagai lokasi pasti.

### 5.10 Web Notification

Gunakan notifikasi internal dashboard.

Jenis notifikasi:

- Listing baru ditemukan.
- Harga turun.
- Harga naik.
- Informasi listing berubah.
- Listing membutuhkan verifikasi.
- Monitoring berhasil.
- Source integration mengalami error.

Tidak perlu menggunakan Telegram atau layanan notifikasi eksternal.

## 6. Arsitektur Project

Gunakan Nx Monorepo.

Struktur awal:

apps/
web/
api/

libs/
database/
shared-types/
shared-utils/
property-domain/
source-adapters/
rumah123/
pinhome/
olx/
ninety-nine/
lamudi/
rumah-com/
dot-property/
monitoring-engine/

prisma/
schema.prisma

deploy/
Dockerfile
docker-compose.yml
nginx/

docs/
PRD.md
TECHNICAL-DESIGN.md
IMPLEMENTATION-PLAN.md

Sesuaikan struktur jika terdapat alasan teknis yang kuat.

Jangan membuat abstraksi berlebihan.

## 7. Database Design

Buat schema database menggunakan Prisma.

Minimal mencakup entity:

- SearchProfile
- Source
- SearchProfileSource
- Listing
- ListingObservation
- ListingPriceHistory
- Favorite
- Notification
- MonitoringRun

Gunakan UUID atau CUID untuk primary key.

Simpan timestamp secara konsisten menggunakan format UTC.

Perhatikan indexing untuk:

- Source ID.
- External ID.
- Listing URL.
- Harga.
- Status.
- First seen date.
- Koordinat dan lokasi jika dibutuhkan.

Pastikan database hanya memiliki satu application writer.

Siapkan migration dan mekanisme backup SQLite.

## 8. Runtime dan Deployment

### Development

Aplikasi dikembangkan menggunakan Mac pribadi.

### Production

Aplikasi dijalankan pada VPS pribadi.

VPS menjalankan:

- Next.js.
- NestJS.
- Daily monitoring scheduler.
- SQLite.
- Backup process.

Dashboard dapat diakses dari browser desktop maupun smartphone.

Gunakan HTTPS.

Jangan mengekspos database ke internet.

Sediakan autentikasi sederhana untuk melindungi dashboard personal.

## 9. Development Standards

Ikuti aturan berikut:

1. Gunakan TypeScript strict mode.
2. Ikuti prinsip SOLID jika memang relevan.
3. Pisahkan business logic dari controller.
4. Gunakan dependency injection NestJS.
5. Hindari duplikasi kode.
6. Gunakan shared types untuk kontrak frontend dan backend.
7. Validasi semua input.
8. Gunakan environment variables untuk konfigurasi.
9. Jangan menyimpan secret di repository.
10. Gunakan error handling yang konsisten.
11. Tambahkan logging untuk background jobs.
12. Tulis unit test untuk business logic.
13. Tulis integration test untuk operasi database.
14. Dokumentasikan keputusan teknis yang penting.

Jangan menambahkan dependency hanya untuk menyelesaikan masalah sederhana yang bisa ditangani dengan kode standar.

## 10. Development Workflow

Kerjakan project secara bertahap.

Sebelum mengimplementasikan setiap fase:

1. Periksa kondisi repository.
2. Baca dokumentasi project.
3. Identifikasi dependency yang diperlukan.
4. Buat rencana implementasi.
5. Identifikasi risiko teknis.
6. Implementasikan fitur sesuai fase.
7. Jalankan lint.
8. Jalankan type checking.
9. Jalankan unit test.
10. Perbaiki error.
11. Laporkan perubahan file dan hasil pengujian.

Jangan melanjutkan ke fase berikutnya jika fase sebelumnya belum selesai dan tervalidasi.

Jangan mengubah implementasi yang sudah berfungsi tanpa alasan yang jelas.

Jika menemukan masalah arsitektur, jelaskan terlebih dahulu sebelum melakukan perubahan besar.

## 11. Implementation Phases

Ikuti urutan berikut:

### Phase 0 — Project Foundation

- Setup Nx.
- Setup Next.js.
- Setup NestJS.
- Setup Prisma.
- Setup SQLite.
- Setup shared libraries.
- Setup linting dan testing.
- Setup Docker.

### Phase 1 — Search Profile

- CRUD search profile.
- Location configuration.
- Radius filter.
- Price filter.
- Property filters.
- Keyword filters.

### Phase 2 — Listing Management

- Listing CRUD.
- Manual URL capture.
- Manual metadata entry.
- CSV import.
- Source management.
- Favorites.
- Shortlist.

### Phase 3 — Monitoring Engine

- Daily scheduler.
- Authorized data ingestion.
- Data normalization.
- Duplicate detection.
- First seen tracking.
- Price history.
- Listing classification.

### Phase 4 — Dashboard

- Dashboard overview.
- Listing feed.
- Listing detail.
- Search dan filtering.
- Sorting.
- Notification center.
- Map view.

### Phase 5 — VPS Deployment

- Docker deployment.
- Nginx.
- HTTPS.
- Environment configuration.
- Daily scheduler validation.
- SQLite backup.
- Health check.
- Log management.

### Phase 6 — Source Expansion

- Evaluasi integrasi setiap platform.
- Implementasi adapter yang diizinkan.
- Email alert ingestion jika tersedia.
- Peningkatan duplicate detection.
- Perbaikan kualitas data.

## 12. Definition of Done

Project dianggap selesai jika:

1. Pengguna dapat membuat dan mengelola search profile.
2. Filter lokasi, radius, dan harga berfungsi.
3. Listing dapat disimpan.
4. CSV dapat diimpor.
5. Duplikasi dapat dideteksi.
6. Histori harga tersimpan.
7. Listing dapat diklasifikasikan.
8. Dashboard notification berfungsi.
9. Map view berfungsi.
10. Daily scheduler berjalan.
11. Aplikasi berjalan pada VPS.
12. Database dapat di-backup dan di-restore.
13. Dashboard responsive.
14. Source integration mematuhi ketentuan platform.

## 13. Initial Task — Start Here

Mulai dari Phase 0 — Project Foundation.

Langkah pertama:

1. Periksa repository saat ini.
2. Identifikasi apakah repository kosong atau sudah memiliki project.
3. Periksa versi Node.js, package manager, dan Nx jika tersedia.
4. Tentukan struktur workspace.
5. Buat implementation plan Phase 0.
6. Jelaskan dependency yang akan digunakan.
7. Identifikasi potensi masalah teknis.

Setelah rencana disusun, implementasikan Phase 0.

Jangan langsung mengerjakan Phase 1 atau fase berikutnya.

Setelah Phase 0 selesai:

- Jalankan seluruh validasi.
- Pastikan project dapat dijalankan.
- Laporkan hasil pengujian.
- Dokumentasikan struktur project.

Tunggu instruksi berikutnya sebelum melanjutkan ke Phase 1.

---

**Prinsip utama: Build a simple, reliable, maintainable, zero-budget personal application. Prioritize practical functionality over unnecessary complexity.**

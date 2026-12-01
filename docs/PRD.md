# PRD — Personal House Rental Finder

Ringkasan kebutuhan produk. Sumber instruksi lengkap untuk pengembangan ada di
[AGENTS.md](../AGENTS.md); bila ada perbedaan, `AGENTS.md` yang berlaku.

## 1. Tujuan

Aplikasi web **personal** untuk mencari, menyimpan, dan memonitor rumah yang
disewakan dari beberapa platform properti di Indonesia, dalam satu dashboard.

- Mengurangi kebutuhan membuka banyak platform setiap hari.
- Memfilter berdasarkan lokasi, radius, dan harga.
- Mendeteksi listing yang baru ditemukan, dan membedakannya dari listing yang
  baru dipublikasikan.
- Memonitor perubahan harga dan menyimpan histori listing.

## 2. Batasan

Satu pengguna, tanpa tujuan komersial, tanpa subscription, tanpa payment
gateway, tanpa multi-user atau role. Tanpa budget: tidak ada API berbayar dan
tidak ada layanan scraping komersial. Utamakan solusi gratis, sederhana, dan
bisa dijalankan sendiri.

## 3. Sumber listing

Rumah123, Pinhome, OLX, 99.co, Lamudi, Rumah.com, Dot Property. Tiap platform
punya adapter sendiri dengan status `AVAILABLE`, `PENDING_REVIEW`,
`MANUAL_ONLY`, atau `DISABLED`. Aturan integrasi ada di
[source-compliance.md](./source-compliance.md).

## 4. Fitur

| #    | Fitur                 | Ringkasan                                                                                                                                                                                                                                               |
| ---- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 5.1  | Search profile        | Banyak profil: lokasi + radius (km), harga min/maks + periode (bulanan/tahunan), kamar tidur/mandi, luas tanah/bangunan minimum, furnished, keyword include/exclude, pilihan sumber. Aktif/nonaktif, edit, hapus.                                       |
| 5.2  | Listing               | Simpan lewat URL manual, metadata manual, atau CSV. Data yang tidak diketahui disimpan `null`, tidak diisi asumsi.                                                                                                                                      |
| 5.3  | Monitoring            | Engine harian (24 jam): profil aktif, data sumber sah, data impor, normalisasi, duplikasi, perubahan, histori harga, notifikasi, log. Satu adapter gagal tidak menghentikan yang lain.                                                                  |
| 5.4  | Klasifikasi           | Usia: `NEW` (<=7 hari), `RECENT` (8-30), `OLD` (>30), `UNKNOWN_AGE`. Penemuan: `NEWLY_DISCOVERED` (bukan sama dengan `NEW`). Status: `ACTIVE`, `NOT_DETECTED`, `REMOVED`, `EXPIRED`. Listing yang tidak ditemukan tidak otomatis dianggap sudah disewa. |
| 5.5  | Harga                 | Histori harga; deteksi turun, naik, ganti periode, harga hilang; timeline; perbandingan pada satuan periode yang sama.                                                                                                                                  |
| 5.6  | Duplikasi             | URL, external ID, lokasi, harga, judul, spesifikasi. Keyakinan rendah tidak digabung otomatis.                                                                                                                                                          |
| 5.7  | Favorit dan shortlist | Favorit, catatan, status: `NEW`, `INTERESTED`, `CONTACTED`, `SURVEY_SCHEDULED`, `VISITED`, `NEGOTIATING`, `REJECTED`, `RENTED_BY_ME`.                                                                                                                   |
| 5.8  | Dashboard             | Ringkasan, card dan tabel, search, filter, sort, pagination, detail, peta, pusat notifikasi.                                                                                                                                                            |
| 5.9  | Peta                  | Leaflet + OpenStreetMap: lokasi acuan, lingkaran radius, pin rumah, harga, jarak. Koordinat perkiraan tidak ditampilkan sebagai lokasi pasti.                                                                                                           |
| 5.10 | Notifikasi            | Hanya di dashboard: listing baru, harga turun/naik, info berubah, perlu verifikasi, monitoring berhasil, error sumber.                                                                                                                                  |

## 5. Data

Entity minimal: `SearchProfile`, `Source`, `SearchProfileSource`, `Listing`,
`ListingObservation`, `ListingPriceHistory`, `Favorite`, `Notification`,
`MonitoringRun`. Primary key UUID/CUID, timestamp UTC, indeks pada source ID,
external ID, URL listing, harga, status, first seen, dan lokasi. Satu application
writer untuk SQLite; migration dan backup disiapkan.

## 6. Runtime

Pengembangan di Mac pribadi. Produksi di VPS pribadi: Next.js, NestJS, scheduler
harian, SQLite, dan proses backup. Dashboard bisa dibuka dari desktop dan
smartphone, lewat HTTPS, dengan autentikasi sederhana. Database tidak boleh
terekspos ke internet.

## 7. Definition of Done

1. Search profile bisa dibuat dan dikelola.
2. Filter lokasi, radius, dan harga berfungsi.
3. Listing bisa disimpan.
4. CSV bisa diimpor.
5. Duplikasi terdeteksi.
6. Histori harga tersimpan.
7. Listing terklasifikasi.
8. Notifikasi dashboard berfungsi.
9. Peta berfungsi.
10. Scheduler harian berjalan.
11. Aplikasi berjalan di VPS.
12. Database bisa di-backup dan di-restore.
13. Dashboard responsif.
14. Integrasi sumber mematuhi ketentuan platform.

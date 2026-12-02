# monitoring-engine

Recorder perubahan listing dan run monitoring harian (Phase 3).

- `ListingChangeRecorder`: dipanggil di dalam transaksi setiap create, edit,
  impor CSV, dan verifikasi. Mencatat `ListingObservation`, `ListingPriceHistory`,
  dan notifikasi untuk perubahan yang cocok dengan profil aktif.
- `MonitoringEngine`: run harian per sumber dengan isolasi kegagalan. Satu run
  aktif per proses. Hasil dicatat di `MonitoringRun`.
- Aturan murni (harga, klasifikasi, kecocokan profil, duplikat) ada di
  `property-domain`, bukan di sini.

Penjadwalan (`@Cron`) ada di `apps/api/src/monitoring`, bukan di lib ini.

Pengujian: integration test di `apps/api` karena engine memakai SQLite nyata.

Boleh bergantung pada: `type:shared`, `type:domain`, `type:data`.

Lihat `docs/TECHNICAL-DESIGN.md` section 13 untuk aturan lengkap.

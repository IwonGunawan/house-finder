# source-adapters

Satu adapter independen per platform sumber, masing-masing di foldernya sendiri: `rumah123`, `pinhome`, `olx`, `ninety-nine` (99.co), `lamudi`, `rumah-com`, `dot-property`. Adapter hanya memakai jalur yang diizinkan (lihat `docs/source-compliance.md`) dan punya status integrasi `AVAILABLE`, `PENDING_REVIEW`, `MANUAL_ONLY`, atau `DISABLED`. Belum ada kode (Phase 2 dan 6).

Boleh bergantung pada: `type:shared`, `type:domain`.

Kerangka ini sengaja kosong; lihat `docs/IMPLEMENTATION-PLAN.md` untuk fase pengisiannya.

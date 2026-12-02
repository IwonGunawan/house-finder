# source-adapters

Satu adapter independen per platform sumber, masing-masing di foldernya sendiri: `rumah123`, `pinhome`, `olx`, `ninety-nine` (99.co), `lamudi`, `rumah-com`, `dot-property`. Adapter hanya memakai jalur yang diizinkan (lihat `docs/source-compliance.md`) dan punya status integrasi `AVAILABLE`, `PENDING_REVIEW`, `MANUAL_ONLY`, atau `DISABLED`.

Belum ada adapter. Phase 3 hanya menyediakan ingest manual dan CSV. Kontrak adapter ditetapkan di Phase 6, bersama sumber pertama yang lolos peninjauan izin.

Boleh bergantung pada: `type:shared`, `type:domain`.

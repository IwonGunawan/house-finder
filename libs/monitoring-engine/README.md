# monitoring-engine

Orkestrasi monitoring harian: memuat profil aktif, memproses data dari adapter, normalisasi, deteksi duplikasi, histori harga, notifikasi, dan log eksekusi. Satu adapter gagal tidak boleh menghentikan proses lain. Belum ada kode (Phase 3).

Boleh bergantung pada: `type:shared`, `type:domain`, `type:adapter`, `type:data`.

Kerangka ini sengaja kosong; lihat `docs/IMPLEMENTATION-PLAN.md` untuk fase pengisiannya.

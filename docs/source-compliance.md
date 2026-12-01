# Kebijakan sumber data

Aplikasi ini hanya untuk penggunaan pribadi. Setiap platform punya adapter
independen (`libs/source-adapters/src/<platform>`).

## Yang diizinkan

- API resmi atau public data feed yang penggunaannya memang diizinkan.
- Email alert resmi yang dapat diakses secara sah.
- Input URL listing secara manual.
- Input metadata listing secara manual.
- Import CSV yang disediakan pengguna.

## Yang dilarang (jangan diimplementasikan)

1. Scraping yang bertentangan dengan Terms of Service platform.
2. Bypass CAPTCHA.
3. Bypass proteksi anti-bot.
4. Login otomatis tanpa izin.
5. Mengakses endpoint internal yang tidak diperuntukkan bagi publik.
6. API berbayar.
7. Layanan scraping komersial.

## Status integrasi adapter

| Status           | Arti                                                                            |
| ---------------- | ------------------------------------------------------------------------------- |
| `AVAILABLE`      | Ada jalur otomatis yang diizinkan dan sudah diimplementasikan.                  |
| `PENDING_REVIEW` | Jalur otomatis sedang dievaluasi; belum boleh dipakai.                          |
| `MANUAL_ONLY`    | Tidak ada integrasi otomatis yang diizinkan; hanya URL/metadata manual dan CSV. |
| `DISABLED`       | Dimatikan.                                                                      |

Bila sebuah platform tidak mendukung integrasi otomatis yang diizinkan, pakai
Manual Adapter. Jangan memaksakan integrasi otomatis.

## Aturan implementasi

- Listing yang tidak muncul pada satu pengecekan menjadi `NOT_DETECTED`, bukan
  `REMOVED`. `REMOVED` dan `EXPIRED` hanya bila sumber menyatakannya secara eksplisit.
- Kegagalan satu adapter dicatat dan dilaporkan sebagai notifikasi error
  sumber; adapter lain tetap berjalan.

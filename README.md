# KalenderPedia

Pembuat kalender perusahaan. Logo, warna, foto, dan kontak perusahaan dijadikan kalender 12 bulan yang bisa dibuka online lewat link dan dicetak sebagai PDF.

## Fitur

- **Identitas perusahaan:** logo, nama, slogan, kontak, dan tiga gaya huruf. Warna tema diambil otomatis dari logo dan bisa diganti.
- **Foto per bulan:** satu foto sampul dan 12 foto bulanan, bisa diunggah sekaligus dan diatur posisinya. Ada peringatan untuk foto beresolusi rendah.
- **Tanggal penting:** hari jadi atau acara perusahaan ditandai dengan warna mereka.
- **Kalender online:** tiap kalender punya halaman sendiri di `/k/<nama-perusahaan>-2027`, nyaman dibuka di HP.
- **Cetak / PDF:** A4 atau A3, tegak atau mendatar, 13 halaman.
- **Kalender Indonesia 2027:** libur nasional, cuti bersama, dan pasaran Jawa.

## Teknologi

Tampilan dibuat dengan Next.js dan TypeScript, lalu diekspor menjadi file statis. Servernya PHP dengan MySQL, jadi bisa dipasang di shared hosting biasa. Data kalender disimpan di MySQL, foto dan logo disimpan sebagai file di `data/`.

## Menjalankan di komputer sendiri

Butuh Node.js 20.12 atau lebih baru, PHP 7.4 atau lebih baru dengan `pdo_mysql`, dan MySQL atau MariaDB (misalnya dari XAMPP).

1. Buat database kosong.
2. Salin `php/konfigurasi.contoh.php` menjadi `php/konfigurasi.php` dan isi data MySQL. `kunci` boleh kosong untuk pengembangan lokal.
3. Jalankan:

```bash
npm install
npm run dev
```

Buka http://localhost:3000.

Di Windows dengan XAMPP, langkah 1 dan 2 bisa diganti dengan `npm run db` di terminal terpisah. Perintah itu menjalankan MySQL khusus project di port 3399 dan membuat `php/konfigurasi.php` otomatis.

| Perintah | Kegunaan |
| --- | --- |
| `npm run dev` | Server pengembangan (Next.js dan PHP) |
| `npm run db` | MySQL lokal dari XAMPP |
| `npm run paket` | Membuat `kalenderpedia-hosting.zip` untuk hosting |
| `npm run typecheck` | Memeriksa tipe TypeScript |

## Cara pakai

1. Isi identitas perusahaan dan unggah logo.
2. Unggah foto. Klik kotak bulan untuk mengganti atau menggeser foto.
3. Tambahkan tanggal penting dan pilih bentuk serta ukuran kertas.
4. Klik **Terbitkan online** untuk mendapat link, atau **Cetak / PDF** lalu pilih "Simpan sebagai PDF".

Draf tersimpan otomatis di browser. Kalender yang sudah terbit hanya bisa diperbarui dari browser yang menerbitkannya.

## Hosting

Panduan memasang di shared hosting (cPanel) ada di [HOSTING.md](HOSTING.md).

## Struktur

```
app/                  Halaman dan CSS
  lihat/              Halaman kalender online (dibuka lewat /k/<slug>)
  halaman.css         Desain lembar cetak
components/           Editor, lembar cetak, dan tampilan online
lib/libur.ts          Data libur
lib/kalender.ts       Susunan bulan, pasaran, dan warna
lib/terbit.ts         Mengirim kalender ke server
php/                  API, halaman /k, dan pengaturan server
scripts/              Server pengembangan dan pembuat paket
```

## Data libur

Mengikuti SKB 3 Menteri tertanggal 15 September 2026, dicocokkan dengan [Setneg](https://setneg.go.id/baca/index/inilah_skb_3_menteri_libur_nasional_dan_cuti_bersama_2027) dan [Kemenko PMK](https://kemenkopmk.go.id/node/6444). Untuk tahun berikutnya, perbarui `TAHUN` dan `LIBUR` di `lib/libur.ts`.

## Batasan saat ini

- PDF belum memiliki bleed dan tanda potong untuk percetakan.
- Hanya tersedia untuk tahun 2027.

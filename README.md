# KalenderPedia

Pembuat kalender perusahaan. Logo, warna, foto, dan kontak perusahaan dijadikan kalender 12 bulan yang bisa dibuka online lewat link dan dicetak sebagai PDF.

## Fitur

- **Halaman depan:** pengunjung bisa langsung mencoba nama, warna, dan logo perusahaannya, lalu melanjutkannya di editor.
- **Identitas perusahaan:** logo, nama, slogan, kontak, dan tiga gaya huruf. Warna tema diambil otomatis dari logo dan bisa diganti.
- **Foto per bulan:** satu foto sampul dan 12 foto bulanan, bisa diunggah sekaligus dan diatur posisinya. Ada peringatan untuk foto beresolusi rendah.
- **Tanggal penting:** hari jadi atau acara perusahaan ditandai dengan warna mereka.
- **Kalender online:** tiap kalender punya halaman sendiri di `/k/<nama-perusahaan>-2027`, nyaman dibuka di HP. Kalau nama perusahaan diganti, link ikut nama baru dan link lama otomatis diarahkan.
- **Jenis kalender:** gantung tegak (A3, A4, 32 × 48 cm), gantung mendatar (A3, A4), dan meja (A5, A4), dengan ruang 12 mm untuk spiral atau klem di sisi atas.
- **Cetak / PDF:** 13 halaman dengan ukuran kertas sesuai jenis kalendernya.
- **Kalender Indonesia 2027:** libur nasional, cuti bersama, dan pasaran Jawa.

## Halaman

| Alamat | Isi |
| --- | --- |
| `/` | Halaman depan |
| `/buat` | Editor kalender |
| `/k/<slug>` | Kalender online milik satu perusahaan |

## Teknologi

Tampilan dibuat dengan Next.js dan TypeScript, lalu diekspor menjadi file statis. Servernya PHP dengan MySQL, jadi bisa dipasang di shared hosting biasa. Data kalender disimpan di MySQL, foto dan logo disimpan sebagai file di `data/`.

## Menjalankan di komputer sendiri

Butuh Node.js 20.15 (atau 22.2) atau lebih baru, PHP 7.4 atau lebih baru dengan `pdo_mysql`, dan MySQL atau MariaDB (misalnya dari XAMPP).

1. Buat database kosong.
2. Salin `php/konfigurasi.contoh.php` menjadi `php/konfigurasi.php` dan isi data MySQL. `kunci` boleh kosong untuk pengembangan lokal.
3. Jalankan:

```bash
npm install
npm run dev
```

Buka http://localhost:3000. Halaman depan ada di `/`, editor di `/buat`.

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
3. Tambahkan tanggal penting dan pilih jenis kalender serta ukuran kertas.
4. Klik **Terbitkan online** untuk mendapat link, atau **Cetak / PDF** lalu pilih "Simpan sebagai PDF".

Draf tersimpan otomatis di browser. Kalender yang sudah terbit hanya bisa diperbarui dari browser yang menerbitkannya.

Untuk klien lain, pakai **Mulai kalender baru**. Kalau hanya nama perusahaannya yang diganti, kalender klien sebelumnya akan tertimpa.

## Hosting

Bisa dipasang di shared hosting dengan PHP dan MySQL. Hosting tidak perlu mendukung Node.js.

1. Jalankan `npm run paket` untuk membuat `kalenderpedia-hosting.zip`.
2. Buat subdomain dengan SSL dan database MySQL di cPanel.
3. Unggah dan extract zip di folder subdomain. Pastikan `.htaccess` ikut ada.
4. Salin `konfigurasi.contoh.php` menjadi `konfigurasi.php`, lalu isi:

| Pengaturan | Keterangan |
| --- | --- |
| `kunci` | Kunci untuk menerbitkan kalender, minimal 16 karakter. Jangan diberikan ke klien. |
| `db_host`, `db_port` | Biasanya `localhost` dan `3306` |
| `db_nama`, `db_pengguna`, `db_sandi` | Data MySQL, lengkap dengan awalan akun cPanel |

Tabel `kalender` dan `alamat_lama` (link sebelum ganti nama) dibuat otomatis saat menerbitkan kalender. Untuk memperbarui situs, unggah dan extract zip baru menimpa file lama; push ke GitHub tidak mengubah hosting. Panduan lengkap, cara memperbarui, dan solusi error ada di [HOSTING.md](HOSTING.md).

### Keamanan dan cadangan

- `konfigurasi.php` berisi sandi. File ini tidak masuk git maupun zip, dan jangan pernah diunggah ke repo.
- Selalu buka situs lewat `https://`, karena kunci penerbit dikirim lewat koneksi itu.
- Cadangkan database **dan** folder `data/`. Foto klien hanya ada di `data/`.

## Struktur

```
app/                  Halaman dan CSS
  buat/               Halaman editor
  lihat/              Halaman kalender online (dibuka lewat /k/<slug>)
  beranda.css         Desain halaman depan
  halaman.css         Desain lembar cetak
components/           Halaman depan, editor, lembar cetak, dan tampilan online
lib/libur.ts          Data libur
lib/kalender.ts       Susunan bulan, pasaran, dan warna
lib/terbit.ts         Mengirim kalender ke server
public/contoh/        Ilustrasi contoh di halaman depan
php/                  API, halaman /k, dan pengaturan server
scripts/              Server pengembangan, MySQL lokal, dan pembuat paket
```

## Data libur

Mengikuti SKB 3 Menteri tertanggal 15 September 2026, dicocokkan dengan [Setneg](https://setneg.go.id/baca/index/inilah_skb_3_menteri_libur_nasional_dan_cuti_bersama_2027) dan [Kemenko PMK](https://kemenkopmk.go.id/node/6444). Untuk tahun berikutnya, perbarui `TAHUN` dan `LIBUR` di `lib/libur.ts`, serta `TAHUN` di `php/api/_inti.php`.

## Batasan saat ini

- PDF belum memiliki bleed dan tanda potong untuk percetakan.
- Hanya tersedia untuk tahun 2027.
- Harus dipasang di domain atau subdomain sendiri, belum bisa di subfolder.

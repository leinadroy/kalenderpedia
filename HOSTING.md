# Memasang KalenderPedia di shared hosting

Yang dibutuhkan: PHP 7.4 atau lebih baru dengan `pdo_mysql`, MySQL atau MariaDB, dan Apache atau LiteSpeed (umum di cPanel). Node.js tidak diperlukan di hosting.

Pasang di domain atau **subdomain** sendiri, misalnya `kalender.domainanda.com`. Pemasangan di subfolder seperti `domain.com/kalender` belum didukung.

## 1. Buat paket di laptop

```bash
npm install
npm run paket
```

Hasilnya `kalenderpedia-hosting.zip`. Data klien dan kunci tidak ikut di dalamnya.

## 2. Siapkan domain

Di cPanel, buat subdomain lewat **Domains**, catat folder tujuannya, dan aktifkan SSL di **SSL/TLS Status**. Kunci penerbit dikirim lewat koneksi ini, jadi selalu buka situs dengan `https://`.

## 3. Buat database

Di **MySQL Databases**:

1. Buat database baru.
2. Buat pengguna baru dengan kata sandi kuat.
3. Tambahkan pengguna ke database dengan **ALL PRIVILEGES**.

Nama database dan pengguna biasanya diberi awalan akun, misalnya `akun_kalender`. Tabel dibuat otomatis saat kalender pertama diterbitkan.

## 4. Unggah dan atur

1. Di **File Manager**, buka folder subdomain, unggah zip, lalu klik **Extract**. Hapus zip setelahnya.
2. Salin `konfigurasi.contoh.php` menjadi `konfigurasi.php`.
3. Isi data MySQL dan `kunci` (minimal 16 karakter acak).

File `.htaccess` harus ikut ada di folder itu. Kalau tidak terlihat, aktifkan **Show Hidden Files** di pengaturan File Manager.

## 5. Coba

Buka situsnya, klik **Buka editor**, isi kalender, lalu klik **Terbitkan online**. Editor akan meminta kunci penerbit. Buka link hasilnya dari HP untuk memastikan.

## Memperbarui aplikasi

Jalankan `npm run paket` lagi, unggah, extract menimpa file lama, lalu hapus zip-nya. `konfigurasi.php`, `data/`, dan database tidak tertimpa.

## Cadangan

Cadangkan dua-duanya secara rutin:

- **Database** lewat phpMyAdmin, menu Export
- **Folder `data/`**, berisi foto dan logo klien

## Kalau bermasalah

| Gejala | Yang dicek |
| --- | --- |
| "Database tidak bisa dihubungi" | Nama database, pengguna, dan sandi di `konfigurasi.php`; hak akses pengguna |
| "Penerbitan belum aktif" | `kunci` belum diisi atau kurang dari 16 karakter |
| "Server gagal menyimpan" | Folder situs bisa ditulis (755) dan kuota belum penuh; detail ada di error log |
| Link `/k/...` tidak ditemukan | `.htaccess` ikut terunggah |
| Halaman polos, tombol mati, atau situs tidak bisa dibuka dari satu jaringan saja | Firewall hosting mungkin memblokir IP Anda. Coba dari jaringan lain, lalu minta penyedia hosting membuka blokirnya |
| Error 500 di semua halaman | Hapus baris `Options -Indexes` di `.htaccess`; sebagian hosting melarangnya |

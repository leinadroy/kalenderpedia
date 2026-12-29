# KalenderPedia

Pembuat kalender perusahaan. Logo, warna, foto, dan kontak perusahaan dijadikan kalender 12 bulan yang bisa dibuka online lewat link dan dicetak sebagai PDF.

## Fitur

- **Identitas perusahaan:** logo, nama, slogan, kontak, dan tiga gaya huruf. Warna tema diambil otomatis dari logo dan bisa diganti.
- **Foto per bulan:** satu foto sampul dan 12 foto bulanan, bisa diunggah sekaligus dan diatur posisinya. Ada peringatan untuk foto beresolusi rendah.
- **Tanggal penting:** hari jadi atau acara perusahaan ditandai dengan warna mereka.
- **Kalender online:** tiap kalender punya halaman sendiri di `/k/<nama-perusahaan>-2027`, nyaman dibuka di HP.
- **Cetak / PDF:** A4 atau A3, tegak atau mendatar, 13 halaman.
- **Kalender Indonesia 2027:** libur nasional, cuti bersama, dan pasaran Jawa.

## Menjalankan di komputer sendiri

Butuh Node.js 20.9 atau lebih baru.

```bash
npm install
npm run dev
```

Buka http://localhost:3000.

| Perintah | Kegunaan |
| --- | --- |
| `npm run dev` | Server pengembangan |
| `npm run build` | Build produksi |
| `npm start` | Menjalankan hasil build |
| `npm run typecheck` | Memeriksa tipe TypeScript |

## Cara pakai

1. Isi identitas perusahaan dan unggah logo.
2. Unggah foto. Klik kotak bulan untuk mengganti atau menggeser foto.
3. Tambahkan tanggal penting dan pilih bentuk serta ukuran kertas.
4. Klik **Terbitkan online** untuk mendapat link, atau **Cetak / PDF** lalu pilih "Simpan sebagai PDF".

Draf tersimpan otomatis di browser. Kalender yang sudah terbit hanya bisa diperbarui dari browser yang menerbitkannya.

## Hosting

Salin `.env.example` menjadi `.env.local`, lalu isi:

| Variabel | Keterangan |
| --- | --- |
| `KALENDERPEDIA_KUNCI` | Kunci untuk menerbitkan kalender. Wajib di produksi; tanpa ini penerbitan ditolak. |
| `SITE_URL` | Alamat situs, dipakai untuk gambar pratinjau saat link dibagikan. |

Kalender yang terbit disimpan sebagai file di folder `data/`, jadi server harus punya penyimpanan tetap, misalnya VPS. Hosting serverless seperti Vercel tidak cocok tanpa mengganti `lib/simpanan.ts` ke penyimpanan objek. Folder `data/` tidak ikut ke git, jadi cadangkan secara terpisah.

## Struktur

```
app/                  Halaman, API, dan CSS
  k/[slug]/           Halaman kalender online
  api/kalender/       Menerbitkan dan memperbarui kalender
  api/foto/           Menyajikan foto dan logo
  halaman.css         Desain lembar cetak
components/           Editor, lembar cetak, dan tampilan online
lib/libur.ts          Data libur
lib/kalender.ts       Susunan bulan, pasaran, dan warna
lib/simpanan.ts       Penyimpanan di server
```

## Data libur

Mengikuti SKB 3 Menteri tertanggal 15 September 2026, dicocokkan dengan [Setneg](https://setneg.go.id/baca/index/inilah_skb_3_menteri_libur_nasional_dan_cuti_bersama_2027) dan [Kemenko PMK](https://kemenkopmk.go.id/node/6444). Untuk tahun berikutnya, perbarui `TAHUN` dan `LIBUR` di `lib/libur.ts`.

## Batasan saat ini

- PDF belum memiliki bleed dan tanda potong untuk percetakan.
- Hanya tersedia untuk tahun 2027.

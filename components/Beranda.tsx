"use client";
import { useEffect, useRef, useState } from "react";
import { BENTUK, type Bentuk, HARI, KOSONG, type Kalender, gayaMerek, lengkapi, namaUkuran, ringkas, susunBulan } from "@/lib/kalender";
import { ambilDraf, type Draf, PALET, simpanDraf } from "@/lib/draf";
import { bacaLogo } from "@/lib/gambar";
import { Halaman } from "./Halaman";

const contoh = (nama: string) => ({ src: `/contoh/${nama}.svg`, x: 50, y: 50 });
const JENIS: { bentuk: Bentuk; bulan: number; foto: string; uraian: string }[] = [
  { bentuk: "meja", bulan: 8, foto: "kedai", uraian: "Untuk meja kerja dan kasir." },
  { bentuk: "dinding", bulan: 1, foto: "pelabuhan", uraian: "Foto di atas, tanggal besar di bawah." },
  { bentuk: "mendatar", bulan: 5, foto: "kebun", uraian: "Foto dan tanggal berdampingan." },
];

export function Beranda() {
  const [draf, setDraf] = useState<Draf>({ k: KOSONG, palet: PALET, terbit: null });
  const [adaDraf, setAdaDraf] = useState(false);
  const [diubah, setDiubah] = useState(false);
  const [pesan, setPesan] = useState("");
  const berkas = useRef<HTMLInputElement>(null);
  const { k, palet } = draf;

  // Percobaan di sini memakai draf yang sama dengan editor
  useEffect(() => {
    ambilDraf<Draf>()
      .then((d) => {
        if (!d) return;
        const isi = lengkapi(d.k);
        setDraf({ ...d, k: isi });
        setAdaDraf(!!(isi.perusahaan.trim() || isi.logo || isi.foto.some(Boolean)));
      })
      .catch(() => {});
  }, []);

  const ubah = (p: Partial<Kalender>, paletBaru?: string[]) => {
    setDiubah(true);
    setDraf((d) => ({ ...d, k: { ...d.k, ...p }, palet: paletBaru ?? d.palet }));
  };
  async function pilihLogo(f?: File) {
    if (!f) return;
    try {
      const { src, warna } = await bacaLogo(f);
      ubah(warna[0] ? { logo: src, warna: warna[0] } : { logo: src }, warna.length ? warna : undefined);
      setPesan("");
    } catch (e) { setPesan(e instanceof Error ? e.message : "Logo tidak bisa dibaca."); }
  }
  async function lanjut() {
    try {
      if (diubah) await simpanDraf(draf);
    } catch {
      return setPesan("Browser ini tidak bisa menyimpan draf. Buka editor lewat tombol di kanan atas dan isi di sana.");
    }
    location.assign("/buat");
  }

  /** Kalender pengunjung dengan foto contoh di halaman yang belum terisi */
  const tampil = (bentuk: Bentuk, bulan: number, foto: string): Kalender => ({
    ...k, bentuk, ukuran: BENTUK[bentuk].ukuran[0], jilid: true,
    foto: k.foto.map((f, i) => f ?? (i === bulan ? contoh(foto) : null)),
  });
  const nama = k.perusahaan.trim() || "Nama Perusahaan";
  const online = { ...k, pasaran: true, cuti: true, penting: [{ tanggal: `${k.tahun}-03-17`, nama: "Hari jadi perusahaan" }] };
  const { sel, catatan } = susunBulan(online, 2);

  return (
    <div className="br" style={gayaMerek(k)}>
      <div className="br-merek">
        <header className="br-atas br-isi">
          <strong>KalenderPedia</strong>
          <nav>
            <a href="#jenis">Jenis</a>
            <a href="#online">Kalender online</a>
            <a href="#tanya">Tanya jawab</a>
            <a className="br-garis" href="/buat">Buka editor</a>
          </nav>
        </header>

        <section className="br-hero br-isi">
          <div>
            <h1>Kalender {k.tahun} yang terlihat seperti perusahaan Anda</h1>
            <p className="br-utama">Pakai logo, warna, dan foto sendiri. Cetak untuk dinding atau meja, lalu bagikan juga lewat link.</p>
            <form className="br-coba" onSubmit={(e) => { e.preventDefault(); lanjut(); }}>
              <label htmlFor="nama">Coba dengan nama perusahaan Anda</label>
              <input id="nama" value={k.perusahaan} maxLength={60} autoComplete="organization" placeholder="PT Nama Perusahaan" onChange={(e) => ubah({ perusahaan: e.target.value })} />
              <div className="br-warna" role="group" aria-label="Warna perusahaan">
                {palet.map((w) => <button type="button" key={w} style={{ background: w }} aria-label={`Warna ${w}`} aria-pressed={k.warna === w} onClick={() => ubah({ warna: w })} />)}
                <input type="color" aria-label="Pilih warna sendiri" value={k.warna} onChange={(e) => ubah({ warna: e.target.value })} />
                <button type="button" className="tbl" onClick={() => berkas.current?.click()}>{k.logo ? "Ganti logo" : "Unggah logo"}</button>
                <input ref={berkas} hidden type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; pilihLogo(f); }} />
              </div>
              <button className="tbl utama">{adaDraf ? "Lanjutkan draf Anda" : "Lanjutkan ke editor"}</button>
              <p role="status">{pesan}</p>
            </form>
          </div>
          <div className="br-gantung" role="img" aria-label={`Contoh kalender dinding Januari ${k.tahun} untuk ${nama}`}>
            <Halaman k={tampil("dinding", 1, "pelabuhan")} i={1} />
          </div>
        </section>
      </div>

      <section id="jenis" className="br-jenis br-isi">
        <h2>Untuk dinding dan meja</h2>
        <p className="br-antar">Ketiganya ditampilkan dengan perbandingan ukuran sebenarnya, dan semuanya bisa menyisakan ruang untuk spiral atau klem.</p>
        {JENIS.map(({ bentuk, bulan, foto, uraian }) => (
          <figure key={bentuk} className={`br-${bentuk}`}>
            <div role="img" aria-label={`Contoh ${BENTUK[bentuk].nama.toLowerCase()}`}><Halaman k={tampil(bentuk, bulan, foto)} i={bulan} /></div>
            <figcaption>
              <h3>{BENTUK[bentuk].nama}</h3>
              <p>{uraian}</p>
              <p>{BENTUK[bentuk].ukuran.map((u) => <span key={u}>{namaUkuran(bentuk, u)}</span>)}</p>
            </figcaption>
          </figure>
        ))}
      </section>

      <div className="br-abu">
        <section id="online" className="br-online br-isi">
          <div className={`br-hp f-${k.font}`} role="img" aria-label={`Contoh kalender online Maret ${k.tahun} di HP`}>
            <img src={k.foto[3]?.src ?? "/contoh/kebun.svg"} alt="" />
            <div>
              <strong>{nama}</strong>
              <p className="br-bulan">Maret <span>{k.tahun}</span></p>
              <div className="on-hari">{HARI.map((h) => <span key={h}>{h.slice(0, 3)}</span>)}</div>
              <div className="on-grid">
                {sel.map((s) => (
                  <div key={s.iso} className={["on-sel", !s.bulanIni && "luar", s.merah && "merah", s.cuti && "cuti", s.penting && "penting"].filter(Boolean).join(" ")}>
                    <b>{s.tgl}</b><small>{s.pasaran}</small>
                  </div>
                ))}
              </div>
              <ul className="on-catatan">
                {ringkas(catatan).filter((c) => c.jenis !== "cuti").slice(0, 2).map((c) => <li key={c.nama}><b>{c.tgl.join(", ")}</b><span>{c.nama}</span></li>)}
              </ul>
            </div>
          </div>
          <div>
            <h2>Satu link, terbuka di HP klien</h2>
            <p>Tiap kalender yang diterbitkan punya halaman sendiri dengan foto, kontak, dan warna perusahaan. Klien tinggal membuka link dan bisa mencetaknya dari sana.</p>
            <h3>Tanggalnya sudah terisi</h3>
            <ul className="br-tanda">
              <li className="on-sel merah"><b>10</b><span>Libur nasional {k.tahun} sesuai SKB 3 Menteri</span></li>
              <li className="on-sel cuti"><b>12</b><span>Cuti bersama, bisa dimatikan</span></li>
              <li className="on-sel penting"><b>17</b><span>Hari jadi, pameran, atau promo Anda, dengan warna perusahaan</span></li>
              <li className="on-sel"><small>Kliwon</small><span>Pasaran Jawa, bisa dimatikan</span></li>
            </ul>
          </div>
        </section>
      </div>

      <section className="br-cara br-isi">
        <h2>Dari foto sampai siap cetak</h2>
        <ol>
          <li><h3>Isi identitas</h3><p>Unggah logo, dan warna kalender mengikuti warna logonya. Tambahkan slogan serta kontak.</p></li>
          <li><h3>Unggah foto</h3><p>Pilih beberapa foto sekaligus untuk mengisi sampul dan dua belas bulan, lalu geser posisinya kalau perlu.</p></li>
          <li><h3>Cetak atau terbitkan</h3><p>Simpan PDF 13 halaman dengan ukuran kertas yang pas, atau terbitkan menjadi link.</p></li>
        </ol>
      </section>

      <section id="tanya" className="br-tanya br-isi">
        <h2>Tanya jawab</h2>
        <div>
          <details open><summary>Berapa foto yang harus disiapkan?</summary><p>Tiga belas: satu untuk sampul dan satu untuk tiap bulan. Halaman tanpa foto tetap tampil rapi dengan warna perusahaan. Untuk cetak, pakai foto asli dari kamera, bukan yang dikirim lewat WhatsApp. Editor memberi tahu kalau resolusi foto terlalu rendah.</p></details>
          <details><summary>Apakah semua orang bisa menerbitkan link?</summary><p>Membuat kalender dan menyimpan PDF bisa langsung dilakukan. Untuk menerbitkan link diperlukan kunci penerbit dari pengelola situs.</p></details>
          <details><summary>Apakah kalender online bisa diubah lagi?</summary><p>Bisa, dari browser yang dipakai menerbitkannya. Link-nya tetap sama, kecuali nama perusahaannya diganti. Saat itu link ikut nama baru, dan link lama otomatis diarahkan ke sana.</p></details>
          <details><summary>Di mana foto saya disimpan?</summary><p>Selama belum diterbitkan, foto dan draf hanya ada di browser Anda. Setelah diterbitkan, foto disimpan di server situs ini dan bisa dilihat oleh siapa pun yang punya link.</p></details>
          <details><summary>Apakah PDF bisa langsung dibawa ke percetakan?</summary><p>Bisa, ukuran halamannya sudah sesuai. PDF belum memiliki bleed dan tanda potong, jadi tanyakan dulu ke percetakan apakah mereka membutuhkannya.</p></details>
        </div>
      </section>

      <footer className="br-merek">
        <div className="br-akhir br-isi">
          <h2>Mulai dari logo Anda</h2>
          <a className="tbl utama" href="/buat">Buka editor</a>
          <p>KalenderPedia. Gambar pada contoh di halaman ini adalah ilustrasi.</p>
        </div>
      </footer>
    </div>
  );
}

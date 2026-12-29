"use client";
import { useEffect, useRef, useState } from "react";
import { BENTUK, type Bentuk, BULAN, KOSONG, type Kalender, lengkapi, namaUkuran, type Ukuran } from "@/lib/kalender";
import { bacaFoto, bacaLogo } from "@/lib/gambar";
import { PerluKunci, type Terbit, terbitkanKalender } from "@/lib/terbit";
import { ambilDraf, type Draf, PALET, simpanDraf } from "@/lib/draf";
import { Halaman } from "./Halaman";
import { AturKertas } from "./AturKertas";

const LABEL = ["Sampul", ...BULAN];

export function Editor() {
  const [k, setK] = useState<Kalender>(KOSONG);
  const [palet, setPalet] = useState(PALET);
  const [terbit, setTerbit] = useState<Terbit | null>(null);
  const [siap, setSiap] = useState(false);
  const [slot, setSlot] = useState<number | null>(null);
  const [sibuk, setSibuk] = useState("");
  const [pesan, setPesan] = useState<{ teks: string; salah?: boolean } | null>(null);
  const [kunci, setKunci] = useState("");
  const [perluKunci, setPerluKunci] = useState(false);
  const satu = useRef<HTMLInputElement>(null);

  const ubah = (p: Partial<Kalender>) => setK((s) => ({ ...s, ...p }));
  const gagal = (e: unknown) => setPesan({ teks: e instanceof Error ? e.message : "Terjadi kesalahan.", salah: true });

  useEffect(() => {
    ambilDraf<Draf>()
      .then((d) => { if (d) { setK(lengkapi(d.k)); setPalet(d.palet); setTerbit(d.terbit); } })
      .catch(() => {})
      .finally(() => setSiap(true));
  }, []);
  useEffect(() => {
    if (!siap) return;
    const t = setTimeout(() => {
      simpanDraf({ k, palet, terbit } satisfies Draf).catch(() =>
        setPesan({ teks: "Draf tidak tersimpan di browser ini. Jangan tutup halaman sebelum selesai.", salah: true }));
    }, 500);
    return () => clearTimeout(t);
  }, [k, palet, terbit, siap]);

  async function pilihLogo(f?: File) {
    if (!f) return;
    try {
      const { src, warna } = await bacaLogo(f);
      ubah(warna[0] ? { logo: src, warna: warna[0] } : { logo: src });
      if (warna.length) setPalet(warna);
      setPesan(null);
    } catch (e) { gagal(e); }
  }

  async function pilihFoto(files: File[], mulai: number | null) {
    if (!files.length) return;
    setPesan(null);
    const target = mulai !== null ? [mulai] : k.foto.flatMap((f, i) => (f ? [] : [i]));
    const kecil: string[] = [], rusak: string[] = [];
    let terisi = 0;
    for (const f of files) {
      if (terisi >= target.length) break;
      const i = target[terisi];
      setSibuk(`Memproses foto ${terisi + 1} dari ${Math.min(files.length, target.length)}`);
      try {
        const { src, sisi } = await bacaFoto(f);
        setK((s) => ({ ...s, foto: s.foto.map((x, n) => (n === i ? { src, x: 50, y: 50 } : x)) }));
        if (sisi < 1800) kecil.push(LABEL[i]);
        terisi++;
      } catch { rusak.push(f.name); }
    }
    setSibuk("");
    const sisa = files.length - terisi - rusak.length;
    const teks = [
      rusak.length && `Tidak bisa dibaca: ${rusak.join(", ")}.`,
      kecil.length && `Resolusi foto ${kecil.join(", ")} rendah dan bisa pecah saat dicetak.`,
      sisa > 0 && `${sisa} foto tidak dipakai karena semua halaman sudah terisi.`,
    ].filter(Boolean).join(" ");
    if (teks) setPesan({ teks, salah: true });
  }

  function pilihSlot(i: number) {
    setSlot(i);
    document.getElementById(`hal-${i}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    if (!k.foto[i]) satu.current?.click();
  }
  const ubahFoto = (p: { x?: number; y?: number } | null) =>
    setK((s) => ({ ...s, foto: s.foto.map((f, i) => (i === slot && f ? (p ? { ...f, ...p } : null) : f)) }));

  async function terbitkan() {
    if (!k.perusahaan.trim()) return setPesan({ teks: "Isi nama perusahaan dulu sebelum menerbitkan.", salah: true });
    setPesan(null);
    setSibuk("Menerbitkan kalender");
    try {
      const baru = await terbitkanKalender(k, terbit, kunci, (p) => setSibuk(`Mengunggah foto ${p}%`));
      setTerbit(baru);
      setPesan({ teks: terbit && terbit.slug !== baru.slug
        ? "Kalender online sudah diperbarui dan link-nya memakai nama baru. Link lama otomatis diarahkan ke sini."
        : "Kalender online sudah diperbarui." });
    } catch (e) {
      if (e instanceof PerluKunci) setPerluKunci(true);
      gagal(e);
    } finally { setSibuk(""); }
  }

  function cetak() {
    const judul = document.title;
    document.title = `Kalender ${k.tahun} ${k.perusahaan}`.trim();
    window.addEventListener("afterprint", () => { document.title = judul; }, { once: true });
    window.print();
  }

  function baru() {
    if (!confirm("Mulai kalender baru? Draf ini akan dihapus dari browser. Kalender yang sudah terbit tetap online, tapi tidak bisa diubah lagi dari sini.")) return;
    setK(KOSONG); setPalet(PALET); setTerbit(null); setSlot(null); setPesan(null);
  }

  const teks = (n: "perusahaan" | "slogan" | "alamat" | "telepon" | "web" | "email", label: string, maks = 80) => (
    <label className="kolom">{label}
      <input value={k[n]} maxLength={maks} onChange={(e) => ubah({ [n]: e.target.value })} />
    </label>
  );
  const terpilih = slot !== null ? k.foto[slot] : null;

  return (
    <div className="editor">
      <AturKertas k={k} />
      <div className="panel tanpa-cetak">
        <header>
          <h1><a href="/">KalenderPedia</a></h1>
          <p>Kalender {k.tahun} dengan identitas perusahaan</p>
        </header>
        <div className="isian">
          <section>
            <h2>Identitas perusahaan</h2>
            {teks("perusahaan", "Nama perusahaan", 60)}
            {teks("slogan", "Slogan", 90)}
            <div className="baris">
              {k.logo && <div className="logo-kotak" style={{ background: k.latarLogo === "warna" ? k.warna : "#fff" }}><img src={k.logo} alt="Logo terpasang" /></div>}
              <UnggahTombol label={k.logo ? "Ganti logo" : "Unggah logo"} onFile={(f) => pilihLogo(f[0])} />
              {k.logo && <button className="tbl" onClick={() => ubah({ logo: null })}>Hapus</button>}
            </div>
            {k.logo && (
              <label className="centang">
                <input type="checkbox" checked={k.latarLogo === "warna"} onChange={(e) => ubah({ latarLogo: e.target.checked ? "warna" : "putih" })} />
                Pakai latar warna untuk logo putih
              </label>
            )}
            <div className="kolom">Warna perusahaan
              <div className="baris">
                {palet.map((w) => <button key={w} className="swatch" style={{ background: w }} aria-label={`Warna ${w}`} aria-pressed={k.warna === w} onClick={() => ubah({ warna: w })} />)}
                <input type="color" className="pilih-warna" aria-label="Pilih warna sendiri" value={k.warna} onChange={(e) => ubah({ warna: e.target.value })} />
              </div>
            </div>
            <label className="kolom">Gaya huruf
              <select value={k.font} onChange={(e) => ubah({ font: e.target.value as Kalender["font"] })}>
                <option value="tegas">Tegas</option><option value="klasik">Klasik</option><option value="ramah">Ramah</option>
              </select>
            </label>
          </section>

          <section>
            <h2>Foto perusahaan</h2>
            <p>Satu foto untuk sampul dan tiap bulan. Beberapa foto sekaligus akan mengisi halaman yang kosong secara berurutan.</p>
            <div><UnggahTombol banyak label="Unggah banyak foto" onFile={(f) => pilihFoto(f, null)} /></div>
            <div className="slot">
              {LABEL.map((l, i) => (
                <button key={l} className={k.foto[i] ? "isi" : ""} aria-pressed={slot === i} aria-label={`Foto ${l}`} onClick={() => pilihSlot(i)}>
                  {k.foto[i] && <img src={k.foto[i]!.src} alt="" />}
                  <span>{i ? l.slice(0, 3) : l}</span>
                </button>
              ))}
            </div>
            <input ref={satu} hidden type="file" accept="image/*" onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ""; pilihFoto(f, slot); }} />
            {terpilih && slot !== null && (
              <>
                <h2>{LABEL[slot]}</h2>
                <label className="geser">Mendatar<input type="range" min={0} max={100} value={terpilih.x} onChange={(e) => ubahFoto({ x: +e.target.value })} /></label>
                <label className="geser">Tegak<input type="range" min={0} max={100} value={terpilih.y} onChange={(e) => ubahFoto({ y: +e.target.value })} /></label>
                <div className="baris">
                  <button className="tbl" onClick={() => satu.current?.click()}>Ganti foto</button>
                  <button className="tbl" onClick={() => ubahFoto(null)}>Hapus foto</button>
                </div>
              </>
            )}
          </section>

          <section>
            <h2>Kontak</h2>
            {teks("alamat", "Alamat", 90)}
            <div className="dua">{teks("telepon", "Telepon", 30)}{teks("web", "Situs web", 60)}</div>
            {teks("email", "Email", 60)}
          </section>

          <section>
            <h2>Tanggal penting perusahaan</h2>
            <p>Hari jadi, pameran, atau promo. Ditandai dengan warna perusahaan.</p>
            {k.penting.map((p, i) => {
              const ganti = (x: Partial<typeof p>) => ubah({ penting: k.penting.map((q, n) => (n === i ? { ...q, ...x } : q)) });
              return (
                <div className="baris-tgl" key={i}>
                  <input type="date" aria-label="Tanggal" min={`${k.tahun}-01-01`} max={`${k.tahun}-12-31`} value={p.tanggal} onChange={(e) => ganti({ tanggal: e.target.value })} />
                  <input aria-label="Nama acara" placeholder="Hari jadi perusahaan" maxLength={60} value={p.nama} onChange={(e) => ganti({ nama: e.target.value })} />
                  <button className="tbl" aria-label="Hapus tanggal" onClick={() => ubah({ penting: k.penting.filter((_, n) => n !== i) })}>×</button>
                </div>
              );
            })}
            <div><button className="tbl" disabled={k.penting.length >= 40} onClick={() => ubah({ penting: [...k.penting, { tanggal: `${k.tahun}-01-02`, nama: "" }] })}>Tambah tanggal</button></div>
          </section>

          <section>
            <h2>Jenis kalender</h2>
            <div className="dua">
              <label className="kolom">Jenis
                <select value={k.bentuk} onChange={(e) => { const b = e.target.value as Bentuk; ubah({ bentuk: b, ukuran: BENTUK[b].ukuran[0] }); }}>
                  {Object.entries(BENTUK).map(([n, b]) => <option key={n} value={n}>{b.nama}</option>)}
                </select>
              </label>
              <label className="kolom">Ukuran
                <select value={k.ukuran} onChange={(e) => ubah({ ukuran: e.target.value as Ukuran })}>
                  {BENTUK[k.bentuk].ukuran.map((u) => <option key={u} value={u}>{namaUkuran(k.bentuk, u)}</option>)}
                </select>
              </label>
            </div>
            <label className="centang"><input type="checkbox" checked={k.jilid} onChange={(e) => ubah({ jilid: e.target.checked })} />Sisakan ruang spiral atau klem di atas</label>
            {k.jilid && <p>Lubang spiral di pratinjau hanya penanda dan tidak ikut tercetak.</p>}
            <label className="centang"><input type="checkbox" checked={k.pasaran} onChange={(e) => ubah({ pasaran: e.target.checked })} />Tampilkan pasaran Jawa</label>
            <label className="centang"><input type="checkbox" checked={k.cuti} onChange={(e) => ubah({ cuti: e.target.checked })} />Tampilkan cuti bersama</label>
            <div><button className="tbl" onClick={baru}>Mulai kalender baru</button></div>
          </section>
        </div>
        <footer>
          <div role="status">
            {sibuk ? <p className="pesan">{sibuk}…</p> : pesan && <p className={`pesan ${pesan.salah ? "salah" : ""}`}>{pesan.teks}</p>}
          </div>
          {terbit && <a href={`/k/${terbit.slug}`} target="_blank">Buka kalender online</a>}
          {perluKunci && <label className="kolom">Kunci penerbit<input type="password" autoComplete="off" value={kunci} onChange={(e) => setKunci(e.target.value)} /></label>}
          <div className="baris">
            <button className="tbl" disabled={!!sibuk} onClick={cetak}>Cetak / PDF</button>
            <button className="tbl utama" disabled={!!sibuk || !siap} onClick={terbitkan}>{terbit ? "Perbarui online" : "Terbitkan online"}</button>
          </div>
        </footer>
      </div>
      <main className={`lembar ${k.bentuk !== "dinding" ? "lebar" : ""}`}>
        {LABEL.map((l, i) => <Halaman key={l} k={k} i={i} id={`hal-${i}`} />)}
      </main>
    </div>
  );
}

function UnggahTombol({ label, banyak, onFile }: { label: string; banyak?: boolean; onFile: (f: File[]) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <button className="tbl" onClick={() => ref.current?.click()}>{label}</button>
      <input ref={ref} hidden type="file" accept="image/*" multiple={banyak} onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ""; onFile(f); }} />
    </>
  );
}

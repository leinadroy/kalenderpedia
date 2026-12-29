"use client";
import { useEffect, useRef, useState } from "react";
import { BULAN, KOSONG, type Kalender } from "@/lib/kalender";
import { bacaFoto, bacaLogo, keBlob } from "@/lib/gambar";
import { ambilDraf, simpanDraf } from "@/lib/draf";
import { Halaman } from "./Halaman";
import { AturKertas } from "./AturKertas";

type Terbit = { slug: string; token: string };
type Draf = { k: Kalender; palet: string[]; terbit: Terbit | null };
const LABEL = ["Sampul", ...BULAN];
const PALET = ["#1f4e5f", "#8f1d2c", "#1d5c3a", "#e0a100"];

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
      .then((d) => { if (d) { setK({ ...KOSONG, ...d.k }); setPalet(d.palet); setTerbit(d.terbit); } })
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
      const form = new FormData();
      if (k.logo) form.set("logo.png", await keBlob(k.logo));
      for (const [i, f] of k.foto.entries()) if (f) {
        form.set(`${i}.jpg`, await keBlob(f.src));
        form.set(`${i}-web.jpg`, await keBlob(f.src, 1600));
      }
      form.set("data", JSON.stringify({ ...k, logo: null, foto: k.foto.map((f) => f && { src: "", x: f.x, y: f.y }) }));
      if (terbit) { form.set("slug", terbit.slug); form.set("token", terbit.token); }
      const r = await fetch("/api/kalender", { method: "POST", body: form, headers: { "x-kunci": encodeURIComponent(kunci) } });
      const j = await r.json().catch(() => ({ pesan: "Server tidak merespons dengan benar." }));
      if (r.status === 401) setPerluKunci(true);
      if (!r.ok) throw new Error(j.pesan);
      setTerbit(j);
      setPesan({ teks: "Kalender online sudah diperbarui." });
    } catch (e) { gagal(e); } finally { setSibuk(""); }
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
          <h1>KalenderPedia</h1>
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
            <h2>Format</h2>
            <div className="dua">
              <label className="kolom">Bentuk
                <select value={k.bentuk} onChange={(e) => ubah({ bentuk: e.target.value as Kalender["bentuk"] })}>
                  <option value="dinding">Tegak</option><option value="meja">Mendatar</option>
                </select>
              </label>
              <label className="kolom">Ukuran
                <select value={k.ukuran} onChange={(e) => ubah({ ukuran: e.target.value as Kalender["ukuran"] })}>
                  <option>A4</option><option>A3</option>
                </select>
              </label>
            </div>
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
      <main className={`lembar ${k.bentuk === "meja" ? "lebar" : ""}`}>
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

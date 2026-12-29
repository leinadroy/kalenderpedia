"use client";
import { useEffect, useRef, useState } from "react";
import { BULAN, HARI, type Kalender, gayaMerek, ringkas, susunBulan } from "@/lib/kalender";
import { AturKertas } from "./AturKertas";
import { Halaman } from "./Halaman";

export function KalenderOnline({ ringan: k, penuh, cetakAwal }: { ringan: Kalender; penuh: Kalender; cetakAwal: boolean }) {
  const [bulan, setBulan] = useState(0);
  const [hariIni, setHariIni] = useState("");
  const [lembar, setLembar] = useState(cetakAwal);
  const [menyiapkan, setMenyiapkan] = useState(false);
  const [salin, setSalin] = useState("");
  const cetakRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const d = new Date();
    setHariIni([d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-"));
    if (d.getFullYear() === k.tahun) setBulan(d.getMonth());
  }, [k.tahun]);

  // Foto resolusi cetak baru diunduh saat tombol cetak ditekan
  useEffect(() => {
    if (!menyiapkan || !lembar) return;
    let batal = false;
    Promise.allSettled([...cetakRef.current!.querySelectorAll("img")].map((i) => i.decode())).then(() => {
      if (batal) return;
      setMenyiapkan(false);
      window.print();
    });
    return () => { batal = true; };
  }, [menyiapkan, lembar]);

  async function bagikan() {
    const url = location.origin + location.pathname;
    try {
      if (navigator.share) return await navigator.share({ title: document.title, url });
      await navigator.clipboard.writeText(url);
      setSalin("Link disalin");
    } catch (e) {
      if ((e as Error).name !== "AbortError") setSalin("Salin link dari bilah alamat");
    }
    setTimeout(() => setSalin(""), 2500);
  }

  const { sel, catatan } = susunBulan(k, bulan);
  const foto = k.foto[bulan + 1] ?? k.foto[0];
  const web = k.web.trim().replace(/^https?:\/\//i, "");

  return (
    <>
      <AturKertas k={k} />
      <div className={`online f-${k.font}`} style={gayaMerek(k)}>
        <header className="on-atas">
          {k.logo && <img className={k.latarLogo === "warna" ? "berwarna" : ""} src={k.logo} alt="" />}
          <div><strong>{k.perusahaan}</strong>{k.slogan && <p>{k.slogan}</p>}</div>
          <div className="baris">
            <button className="tbl" onClick={bagikan} aria-live="polite">{salin || "Bagikan"}</button>
            <button className="tbl" disabled={menyiapkan} onClick={() => { setLembar(true); setMenyiapkan(true); }}>{menyiapkan ? "Menyiapkan…" : "Cetak / PDF"}</button>
          </div>
        </header>
        <main className="on-utama">
          <div className="on-foto">{foto && <img key={foto.src} src={foto.src} alt="" style={{ objectPosition: `${foto.x}% ${foto.y}%` }} />}</div>
          <div className="on-isi">
            <div className="on-nav">
              <h1 aria-live="polite">{BULAN[bulan]} <span>{k.tahun}</span></h1>
              <button aria-label="Bulan sebelumnya" disabled={bulan === 0} onClick={() => setBulan(bulan - 1)}>‹</button>
              <button aria-label="Bulan berikutnya" disabled={bulan === 11} onClick={() => setBulan(bulan + 1)}>›</button>
            </div>
            <div className="on-hari">{HARI.map((h) => <span key={h}><abbr title={h} style={{ textDecoration: "none" }}>{h.slice(0, 3)}</abbr></span>)}</div>
            <div className="on-grid">
              {sel.map((s) => (
                <div key={s.iso} aria-current={s.iso === hariIni && s.bulanIni ? "date" : undefined}
                  className={["on-sel", !s.bulanIni && "luar", s.merah && "merah", s.cuti && "cuti", s.penting && "penting", s.iso === hariIni && "hari-ini"].filter(Boolean).join(" ")}>
                  <b>{s.tgl}</b>{k.pasaran && <small>{s.pasaran}</small>}
                </div>
              ))}
            </div>
            <ul className="on-catatan">
              {ringkas(catatan).map((c) => <li key={c.jenis + c.nama} className={c.jenis}><b>{c.tgl.join(", ")}</b><span>{c.nama}</span></li>)}
            </ul>
          </div>
        </main>
        <footer className="on-kaki">
          <strong>{k.perusahaan}</strong>
          {k.alamat && <span>{k.alamat}</span>}
          {k.telepon && <a href={`tel:${k.telepon.replace(/[^\d+]/g, "")}`}>{k.telepon}</a>}
          {web && <a href={`https://${web}`} target="_blank" rel="noopener noreferrer">{web}</a>}
          {k.email && <a href={`mailto:${k.email}`}>{k.email}</a>}
        </footer>
      </div>
      {lembar && <div className="cetak" ref={cetakRef}>{penuh.foto.map((_, i) => <Halaman key={i} k={penuh} i={i} />)}</div>}
    </>
  );
}

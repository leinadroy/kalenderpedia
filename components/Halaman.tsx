import { BULAN, HARI, type Kalender, gayaKertas, kontak, ringkas, susunBulan } from "@/lib/kalender";

function Gambar({ k, i }: { k: Kalender; i: number }) {
  const f = k.foto[i];
  return (
    <div className="hl-foto">
      {f ? (
        <img src={f.src} alt="" style={{ objectPosition: `${f.x}% ${f.y}%` }} />
      ) : (
        <span className="hl-kosong" aria-hidden>{i === 0 ? String(k.tahun).slice(2) : i}</span>
      )}
      {k.logo && (
        <div className={`hl-logo ${k.latarLogo === "warna" ? "berwarna" : ""}`}>
          <img src={k.logo} alt={`Logo ${k.perusahaan}`} />
        </div>
      )}
    </div>
  );
}

/** Satu lembar cetak. i = 0 sampul, 1-12 bulan. Semua ukuran memakai satuan --u (lihat gayaKertas). */
export function Halaman({ k, i, id }: { k: Kalender; i: number; id?: string }) {
  const nama = k.perusahaan.trim() || "Nama Perusahaan";
  const info = kontak(k);
  const kelas = `kertas ${k.bentuk} ${k.bentuk === "dinding" ? "" : "lanskap"} ${k.jilid ? "jilid" : ""} f-${k.font}`;

  if (i === 0)
    return (
      <div id={id} className={kelas} style={gayaKertas(k)}>
        <article className="hl sampul" aria-label="Sampul">
          <Gambar k={k} i={0} />
          <div className="hl-judul">
            <p className="hl-tahun">{k.tahun}</p>
            <div>
              <h2>{nama}</h2>
              {k.slogan && <p className="hl-slogan">{k.slogan}</p>}
              {info.length > 0 && <p className="hl-info">{info.map((t) => <span key={t}>{t}</span>)}</p>}
            </div>
          </div>
        </article>
      </div>
    );

  const { sel, catatan } = susunBulan(k, i - 1);
  return (
    <div id={id} className={kelas} style={gayaKertas(k)}>
      <article className="hl" aria-label={`${BULAN[i - 1]} ${k.tahun}`}>
        <Gambar k={k} i={i} />
        <div className="hl-isi">
          <header className="hl-bulan"><h2>{BULAN[i - 1]}</h2><span>{k.tahun}</span></header>
          <div className="hl-hari">{HARI.map((h) => <span key={h}>{h}</span>)}</div>
          <div className="hl-grid">
            {sel.map((s) => (
              <div key={s.iso} className={["hl-sel", !s.bulanIni && "luar", s.merah && "merah", s.cuti && "cuti", s.penting && "penting"].filter(Boolean).join(" ")}>
                <b>{s.tgl}</b>
                {k.pasaran && <small>{s.pasaran}</small>}
              </div>
            ))}
          </div>
          <ul className="hl-catatan">
            {ringkas(catatan).map((c) => <li key={c.jenis + c.nama} className={c.jenis}><b>{c.tgl.join(", ")}</b> {c.nama}</li>)}
          </ul>
        </div>
        <footer className="hl-kaki">
          <strong>{nama}</strong>
          <p>{info.length ? info.map((t) => <span key={t}>{t}</span>) : k.slogan}</p>
        </footer>
      </article>
    </div>
  );
}

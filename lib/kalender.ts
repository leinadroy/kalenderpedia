import { LIBUR, TAHUN } from "./libur";

export const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
export const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const PASARAN = ["Legi", "Pahing", "Pon", "Wage", "Kliwon"];

/** Lebar x tinggi dalam mm, posisi tegak */
const KERTAS = { A5: [148, 210], A4: [210, 297], A3: [297, 420], "32x48": [320, 480] } as const;
export type Ukuran = keyof typeof KERTAS;
export type Bentuk = "dinding" | "mendatar" | "meja";
export const BENTUK: Record<Bentuk, { nama: string; ukuran: Ukuran[] }> = {
  dinding: { nama: "Gantung tegak", ukuran: ["A3", "A4", "32x48"] },
  mendatar: { nama: "Gantung mendatar", ukuran: ["A3", "A4"] },
  meja: { nama: "Kalender meja", ukuran: ["A5", "A4"] },
};
const RUANG_JILID = 12;

export function ukuranKertas(k: Kalender): [number, number] {
  const [a, b] = KERTAS[k.ukuran];
  return k.bentuk === "dinding" ? [a, b] : [b, a];
}
export const namaUkuran = (bentuk: Bentuk, u: Ukuran) => {
  const [a, b] = KERTAS[u].map((n) => String(n / 10).replace(".", ","));
  const cm = bentuk === "dinding" ? `${a} × ${b} cm` : `${b} × ${a} cm`;
  return u === "32x48" ? cm : `${u} (${cm})`;
};
/** Lengkapi data lama dan pastikan ukuran cocok dengan bentuknya */
export function lengkapi(k: Partial<Kalender>): Kalender {
  const n = { ...KOSONG, ...k };
  if (n.bentuk === "meja" && n.ukuran === "A3") n.bentuk = "mendatar";
  if (!BENTUK[n.bentuk].ukuran.includes(n.ukuran)) n.ukuran = BENTUK[n.bentuk].ukuran[0];
  return n;
}

export type Foto = { src: string; x: number; y: number };
export type TanggalPenting = { tanggal: string; nama: string };
export type Kalender = {
  tahun: number;
  perusahaan: string;
  slogan: string;
  alamat: string;
  telepon: string;
  web: string;
  email: string;
  warna: string;
  font: "tegas" | "klasik" | "ramah";
  logo: string | null;
  latarLogo: "putih" | "warna";
  /** Indeks 0 = sampul, 1-12 = Januari-Desember */
  foto: (Foto | null)[];
  penting: TanggalPenting[];
  ukuran: Ukuran;
  bentuk: Bentuk;
  /** Sisakan ruang kosong di tepi atas untuk spiral atau klem */
  jilid: boolean;
  pasaran: boolean;
  cuti: boolean;
};

export const KOSONG: Kalender = {
  tahun: TAHUN, perusahaan: "", slogan: "", alamat: "", telepon: "", web: "", email: "",
  warna: "#1f4e5f", font: "tegas", logo: null, latarLogo: "putih",
  foto: Array(13).fill(null), penting: [], ukuran: "A3", bentuk: "dinding", jilid: true, pasaran: true, cuti: true,
};

export type Sel = {
  iso: string; tgl: number; hari: number; bulanIni: boolean;
  pasaran: string; merah: boolean; cuti: boolean; penting: boolean;
};
export type Catatan = { tgl: number; nama: string; jenis: "libur" | "cuti" | "penting" };

const HARI_MS = 86_400_000;
// 17 Agustus 1945 = Jumat Legi
const ACUAN = Date.UTC(1945, 7, 17);
export const pasaranDari = (ms: number) => PASARAN[(((Math.round((ms - ACUAN) / HARI_MS)) % 5) + 5) % 5];

export function susunBulan(k: Kalender, bulan: number): { sel: Sel[]; catatan: Catatan[] } {
  const awal = Date.UTC(k.tahun, bulan, 1);
  const geser = new Date(awal).getUTCDay();
  const jumlah = new Date(Date.UTC(k.tahun, bulan + 1, 0)).getUTCDate();
  const total = Math.ceil((geser + jumlah) / 7) * 7;
  const libur = LIBUR.filter((l) => k.cuti || !l.cuti);

  const sel = Array.from({ length: total }, (_, i) => {
    const ms = awal + (i - geser) * HARI_MS;
    const d = new Date(ms);
    const iso = d.toISOString().slice(0, 10);
    const l = libur.find((x) => x.tanggal === iso);
    return {
      iso, tgl: d.getUTCDate(), hari: d.getUTCDay(), bulanIni: d.getUTCMonth() === bulan,
      pasaran: pasaranDari(ms),
      merah: d.getUTCDay() === 0 || !!(l && !l.cuti),
      cuti: !!l?.cuti,
      penting: k.penting.some((p) => p.tanggal === iso && p.nama.trim()),
    };
  });

  const awalan = `${k.tahun}-${String(bulan + 1).padStart(2, "0")}-`;
  const catatan: Catatan[] = [
    ...libur.map((l) => ({ ...l, jenis: l.cuti ? ("cuti" as const) : ("libur" as const) })),
    ...k.penting.filter((p) => p.nama.trim()).map((p) => ({ ...p, jenis: "penting" as const })),
  ]
    .filter((c) => c.tanggal.startsWith(awalan))
    .map((c) => ({ tgl: Number(c.tanggal.slice(8)), nama: c.nama, jenis: c.jenis }))
    .sort((a, b) => a.tgl - b.tgl);
  return { sel, catatan };
}

/** Gabungkan tanggal berurutan dengan nama sama: "9, 12, 15" */
export function ringkas(catatan: Catatan[]) {
  const peta = new Map<string, { tgl: number[]; nama: string; jenis: Catatan["jenis"] }>();
  for (const c of catatan) {
    const kunci = c.jenis + c.nama;
    const ada = peta.get(kunci);
    if (ada) ada.tgl.push(c.tgl);
    else peta.set(kunci, { tgl: [c.tgl], nama: c.nama, jenis: c.jenis });
  }
  return [...peta.values()];
}

/* ---------- warna ---------- */
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const luminans = (hex: string) => {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** Warna teks yang terbaca di atas warna perusahaan */
export const diAtas = (hex: string) => (1.05 / (luminans(hex) + 0.05) >= 4.5 ? "#ffffff" : "#15181b");
/** Warna perusahaan yang digelapkan sampai terbaca di kertas putih */
export function tinta(hex: string) {
  let c = hex;
  for (let i = 0; i < 20 && 1.05 / (luminans(c) + 0.05) < 4.5; i++)
    c = "#" + rgb(c).map((v) => Math.round(v * 0.9).toString(16).padStart(2, "0")).join("");
  return c;
}
export const gayaMerek = (k: Kalender) =>
  ({ "--merek": k.warna, "--di-merek": diAtas(k.warna), "--tinta": tinta(k.warna) }) as React.CSSProperties;

/** --u = satuan desain. Lebar desain 297 untuk gantung mendatar, 210 untuk lainnya. */
export function gayaKertas(k: Kalender) {
  const [lebar, tinggi] = ukuranKertas(k);
  const w = k.bentuk === "mendatar" ? 297 : 210;
  const mm = lebar / w;
  return {
    ...gayaMerek(k), "--w": w, "--h": tinggi / mm, "--mm": `${mm * 0.9999}mm`, "--jilid": k.jilid ? RUANG_JILID / mm : 0,
  } as React.CSSProperties;
}

export const kontak = (k: Kalender) => [k.alamat, k.telepon, k.web, k.email].map((s) => s.trim()).filter(Boolean);

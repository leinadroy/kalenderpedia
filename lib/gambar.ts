const muat = (src: string) =>
  new Promise<HTMLImageElement>((ok, gagal) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => gagal(new Error("Gambar tidak bisa dibaca. Pakai JPG, PNG, WebP, atau SVG."));
    img.src = src;
  });

function gambarUlang(img: HTMLImageElement, maks: number, tipe: string, naik = false) {
  const w = img.naturalWidth || 1000, h = img.naturalHeight || 1000;
  let s = maks / Math.max(w, h);
  if (!naik) s = Math.min(1, s);
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w * s));
  c.height = Math.max(1, Math.round(h * s));
  const x = c.getContext("2d")!;
  if (tipe === "image/jpeg") { x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); }
  x.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

async function dariFile<T>(file: File, fn: (img: HTMLImageElement) => T): Promise<T> {
  const url = URL.createObjectURL(file);
  try { return fn(await muat(url)); } finally { URL.revokeObjectURL(url); }
}

/** Foto untuk cetak: sisi terpanjang maks 3600 px */
export const bacaFoto = (file: File) =>
  dariFile(file, (img) => ({
    src: gambarUlang(img, 3600, "image/jpeg").toDataURL("image/jpeg", 0.9),
    sisi: Math.max(img.naturalWidth, img.naturalHeight),
  }));

/** Logo selalu dijadikan PNG, termasuk SVG */
export const bacaLogo = (file: File) =>
  dariFile(file, (img) => {
    const c = gambarUlang(img, 1200, "image/png", file.type === "image/svg+xml");
    return { src: c.toDataURL("image/png"), warna: warnaUtama(c) };
  });

function warnaUtama(c: HTMLCanvasElement): string[] {
  const k = document.createElement("canvas");
  k.width = k.height = 80;
  const x = k.getContext("2d")!;
  x.drawImage(c, 0, 0, 80, 80);
  const d = x.getImageData(0, 0, 80, 80).data;
  const ember = new Map<string, { n: number; r: number; g: number; b: number }>();
  for (let i = 0; i < d.length; i += 4) {
    const [r, g, b, a] = [d[i], d[i + 1], d[i + 2], d[i + 3]];
    if (a < 200 || Math.min(r, g, b) > 225) continue;
    const kunci = [r, g, b].map((v) => v >> 5).join();
    const e = ember.get(kunci) ?? { n: 0, r: 0, g: 0, b: 0 };
    e.n++; e.r += r; e.g += g; e.b += b;
    ember.set(kunci, e);
  }
  const rata = [...ember.values()]
    .map((e) => {
      const v = [e.r / e.n, e.g / e.n, e.b / e.n];
      // Warna yang jenuh lebih mewakili merek daripada abu-abu atau hitam
      return { v, skor: e.n * (0.25 + (Math.max(...v) - Math.min(...v)) / 255) };
    })
    .sort((a, b) => b.skor - a.skor);
  const pilih: number[][] = [];
  for (const { v } of rata) {
    if (pilih.every((p) => Math.hypot(p[0] - v[0], p[1] - v[1], p[2] - v[2]) > 70)) pilih.push(v);
    if (pilih.length === 4) break;
  }
  return pilih.map((v) => "#" + v.map((n) => Math.round(n).toString(16).padStart(2, "0")).join(""));
}

export async function keBlob(src: string, maks?: number): Promise<Blob> {
  if (!maks) return (await fetch(src)).blob();
  const c = gambarUlang(await muat(src), maks, "image/jpeg");
  return new Promise((ok, gagal) => c.toBlob((b) => (b ? ok(b) : gagal(new Error("Gagal memproses foto"))), "image/jpeg", 0.82));
}

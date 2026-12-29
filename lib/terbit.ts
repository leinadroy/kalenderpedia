import { keBlob } from "./gambar";
import { type Kalender, lengkapi } from "./kalender";

export type Terbit = { slug: string; token: string };
export class PerluKunci extends Error {}

const API = "/api/kalender.php";
// Di bawah batas unggah bawaan PHP dan Nginx
const POTONGAN = 512 * 1024;

async function kirim(url: string, body: BodyInit, headers: Record<string, string>) {
  for (let coba = 1; ; coba++) {
    let r: Response;
    try {
      r = await fetch(url, { method: "POST", body, headers });
    } catch {
      if (coba < 3) { await new Promise((ok) => setTimeout(ok, coba * 800)); continue; }
      throw new Error("Koneksi ke server terputus. Periksa internet, lalu coba lagi.");
    }
    const j = await r.json().catch(() => null);
    if (r.ok && j) return j;
    if (r.status === 401) throw new PerluKunci(j?.pesan);
    throw new Error(j?.pesan ?? `Server menolak permintaan (kode ${r.status}).`);
  }
}

export async function terbitkanKalender(k: Kalender, terbit: Terbit | null, kunci: string, kemajuan: (persen: number) => void): Promise<Terbit> {
  const h = { "x-kunci": encodeURIComponent(kunci) };
  const { id } = await kirim(`${API}?aksi=mulai`, JSON.stringify({ ...terbit }), h);

  const berkas: [string, Blob][] = [];
  if (k.logo) berkas.push(["logo.png", await keBlob(k.logo)]);
  for (const [i, f] of k.foto.entries()) if (f) {
    berkas.push([`${i}.jpg`, await keBlob(f.src)], [`${i}-web.jpg`, await keBlob(f.src, 1600)]);
  }
  const total = berkas.reduce((n, [, b]) => n + b.size, 0);
  let terkirim = 0;
  for (const [nama, b] of berkas)
    for (let p = 0; p < b.size; p += POTONGAN) {
      const potongan = b.slice(p, p + POTONGAN);
      await kirim(`${API}?aksi=berkas&nama=${nama}&posisi=${p}`, potongan, { ...h, "x-unggah": id, "content-type": "application/octet-stream" });
      terkirim += potongan.size;
      kemajuan(Math.floor((terkirim / total) * 100));
    }

  const data = { ...k, logo: null, foto: k.foto.map((f) => f && { x: f.x, y: f.y }) };
  return kirim(`${API}?aksi=selesai`, JSON.stringify({ ...terbit, data }), { ...h, "x-unggah": id });
}

/** `ringan` memakai foto 1600 px untuk layar, `penuh` untuk cetak. null = tidak ditemukan */
export async function ambilKalender(diminta: string): Promise<{ slug: string; ringan: Kalender; penuh: Kalender } | null> {
  const r = await fetch(`${API}?slug=${encodeURIComponent(diminta)}`);
  if (r.status === 404) return null;
  if (!r.ok) throw new Error();
  // slug berbeda dari yang diminta kalau nama perusahaan sudah diganti
  const { slug, versi, data } = (await r.json()) as { slug: string; versi: string; data: Kalender };
  const url = (f: string) => `/api/foto.php?${new URLSearchParams({ slug, file: f, v: versi })}`;
  // Kalender lama belum punya pilihan ruang jilid
  const buat = (akhiran: string): Kalender => ({
    ...lengkapi({ ...data, jilid: data.jilid === true }),
    logo: data.logo && url("logo.png"),
    foto: data.foto.map((f, i) => f && { ...f, src: url(`${i}${akhiran}.jpg`) }),
  });
  return { slug, ringan: buat("-web"), penuh: buat("") };
}

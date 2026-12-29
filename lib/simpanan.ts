import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { KOSONG, type Kalender } from "./kalender";

const AKAR = path.join(process.cwd(), "data", "kalender");
export const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const BERKAS = /^(logo\.png|(1[0-2]|\d)(-web)?\.jpg)$/;
const folder = (slug: string) => path.join(AKAR, slug);

const hash = (s: string) => createHash("sha256").update(s).digest();
export const sama = (a: string, b: string) => timingSafeEqual(hash(a), hash(b));

type Isi = { versi: string; tokenHash: string; data: Kalender };

async function bacaIsi(slug: string): Promise<Isi | null> {
  if (!SLUG.test(slug)) return null;
  try { return JSON.parse(await readFile(path.join(folder(slug), "isi.json"), "utf8")); } catch { return null; }
}
export const bacaBerkas = (slug: string, file: string) =>
  SLUG.test(slug) && BERKAS.test(file) ? readFile(path.join(folder(slug), file)).catch(() => null) : Promise.resolve(null);

/** Kalender siap tampil. `ringan` memakai foto 1600 px. */
export async function bacaKalender(slug: string) {
  const isi = await bacaIsi(slug);
  if (!isi) return null;
  const url = (f: string) => `/api/foto/${slug}/${f}?v=${isi.versi}`;
  const buat = (akhiran: string): Kalender => ({
    ...isi.data,
    logo: isi.data.logo && url("logo.png"),
    foto: isi.data.foto.map((f, i) => f && { ...f, src: url(`${i}${akhiran}.jpg`) }),
  });
  return { ringan: buat("-web"), penuh: buat("") };
}

const str = (v: unknown, maks: number) => (typeof v === "string" ? v.slice(0, maks) : "");
const persen = (v: unknown) => Math.min(100, Math.max(0, Number(v) || 0));
const satuDari = <T extends string>(v: unknown, pilihan: readonly T[]): T => (pilihan.includes(v as T) ? (v as T) : pilihan[0]);

export function rapikan(m: Record<string, unknown>, ada: Set<string>): Kalender {
  const foto = Array.isArray(m.foto) ? m.foto : [];
  const penting = Array.isArray(m.penting) ? m.penting : [];
  return {
    tahun: KOSONG.tahun,
    perusahaan: str(m.perusahaan, 60).trim(), slogan: str(m.slogan, 90), alamat: str(m.alamat, 90),
    telepon: str(m.telepon, 30), web: str(m.web, 60), email: str(m.email, 60),
    warna: /^#[0-9a-f]{6}$/i.test(String(m.warna)) ? String(m.warna) : KOSONG.warna,
    font: satuDari(m.font, ["tegas", "klasik", "ramah"]),
    logo: ada.has("logo.png") ? "logo.png" : null,
    latarLogo: satuDari(m.latarLogo, ["putih", "warna"]),
    foto: Array.from({ length: 13 }, (_, i) =>
      ada.has(`${i}.jpg`) && ada.has(`${i}-web.jpg`) ? { src: "", x: persen(foto[i]?.x), y: persen(foto[i]?.y) } : null),
    penting: penting.slice(0, 40)
      .map((p) => ({ tanggal: str(p?.tanggal, 10), nama: str(p?.nama, 60) }))
      .filter((p) => /^\d{4}-\d\d-\d\d$/.test(p.tanggal) && p.nama.trim()),
    ukuran: satuDari(m.ukuran, ["A4", "A3"]), bentuk: satuDari(m.bentuk, ["dinding", "meja"]),
    pasaran: m.pasaran !== false, cuti: m.cuti !== false,
  };
}

export async function tulisKalender(data: Kalender, berkas: Map<string, Buffer>, lama?: { slug: string; token: string }) {
  let slug = "", token = "";
  if (lama) {
    const isi = await bacaIsi(lama.slug);
    if (isi) {
      if (!sama(hash(lama.token).toString("hex"), isi.tokenHash)) return null;
      ({ slug, token } = lama);
    }
  }
  if (!slug) {
    const dasar = `${data.perusahaan.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "kalender"}-${data.tahun}`;
    slug = dasar;
    while (await bacaIsi(slug)) slug = `${dasar}-${randomBytes(3).toString("hex")}`;
    token = randomBytes(24).toString("hex");
  }
  // Tulis ke folder sementara dulu supaya kalender lama tetap utuh kalau gagal di tengah
  const versi = Date.now().toString(36);
  const sementara = path.join(AKAR, `_${slug}-${randomBytes(4).toString("hex")}`);
  await mkdir(sementara, { recursive: true });
  try {
    for (const [n, b] of berkas) await writeFile(path.join(sementara, n), b);
    const isi: Isi = { versi, tokenHash: hash(token).toString("hex"), data };
    await writeFile(path.join(sementara, "isi.json"), JSON.stringify(isi));
    await rm(folder(slug), { recursive: true, force: true });
    await rename(sementara, folder(slug));
  } catch (e) {
    await rm(sementara, { recursive: true, force: true });
    throw e;
  }
  return { slug, token };
}

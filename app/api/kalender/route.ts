import { BERKAS, rapikan, sama, tulisKalender } from "@/lib/simpanan";

const tolak = (status: number, pesan: string) => Response.json({ pesan }, { status });
const MAKS_FILE = 12 * 1024 * 1024;
const MAKS_TOTAL = 150 * 1024 * 1024;

export async function POST(req: Request) {
  const kunci = process.env.KALENDERPEDIA_KUNCI;
  if (!kunci && process.env.NODE_ENV === "production")
    return tolak(503, "Penerbitan belum aktif: KALENDERPEDIA_KUNCI belum diatur di server.");
  let diberi = "";
  try { diberi = decodeURIComponent(req.headers.get("x-kunci") ?? ""); } catch {}
  if (kunci && !sama(diberi, kunci)) return tolak(401, diberi ? "Kunci penerbit salah." : "Masukkan kunci penerbit untuk melanjutkan.");
  if (Number(req.headers.get("content-length")) > MAKS_TOTAL) return tolak(413, "Total ukuran foto terlalu besar.");

  let form: FormData, mentah: Record<string, unknown>;
  try {
    form = await req.formData();
    mentah = JSON.parse(String(form.get("data")));
    if (!mentah || typeof mentah !== "object") throw 0;
  } catch { return tolak(400, "Data kalender tidak valid."); }

  const berkas = new Map<string, Buffer>();
  for (const [nama, isi] of form) {
    if (typeof isi === "string") continue;
    if (!BERKAS.test(nama) || isi.size > MAKS_FILE) return tolak(400, "Ada gambar yang tidak valid atau terlalu besar.");
    const b = Buffer.from(await isi.arrayBuffer());
    const awal = b.subarray(0, 3).toString("hex");
    if (nama.endsWith(".png") ? awal !== "89504e" : awal !== "ffd8ff") return tolak(400, "Format gambar tidak valid.");
    berkas.set(nama, b);
  }
  const data = rapikan(mentah, new Set(berkas.keys()));
  if (!data.perusahaan) return tolak(400, "Nama perusahaan wajib diisi.");

  const slug = form.get("slug"), token = form.get("token");
  try {
    const hasil = await tulisKalender(data, berkas, typeof slug === "string" && typeof token === "string" ? { slug, token } : undefined);
    return hasil ? Response.json(hasil) : tolak(403, "Kalender ini tidak bisa diubah dari browser ini.");
  } catch (e) {
    console.error(e);
    return tolak(500, "Gagal menyimpan kalender di server.");
  }
}

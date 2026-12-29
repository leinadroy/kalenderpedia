import { bacaBerkas } from "@/lib/simpanan";

export async function GET(_: Request, { params }: { params: Promise<{ slug: string; file: string }> }) {
  const { slug, file } = await params;
  const isi = await bacaBerkas(slug, file);
  if (!isi) return new Response("Tidak ditemukan", { status: 404 });
  return new Response(new Uint8Array(isi), {
    headers: {
      "content-type": file.endsWith(".png") ? "image/png" : "image/jpeg",
      "cache-control": "public, max-age=31536000, immutable",
      "x-content-type-options": "nosniff",
    },
  });
}

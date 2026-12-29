import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { KalenderOnline } from "@/components/KalenderOnline";
import { bacaKalender } from "@/lib/simpanan";

type P = { params: Promise<{ slug: string }>; searchParams: Promise<{ cetak?: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const h = await bacaKalender((await params).slug);
  if (!h) return { title: "Kalender tidak ditemukan" };
  const k = h.ringan;
  const title = `Kalender ${k.tahun} ${k.perusahaan}`;
  const gambar = k.foto.find(Boolean)?.src ?? k.logo;
  return { title, description: k.slogan || title, openGraph: { title, description: k.slogan || title, images: gambar ? [gambar] : [] } };
}

export default async function Page({ params, searchParams }: P) {
  const h = await bacaKalender((await params).slug);
  if (!h) notFound();
  return <KalenderOnline {...h} cetakAwal={(await searchParams).cetak === "1"} />;
}

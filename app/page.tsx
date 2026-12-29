import type { Metadata } from "next";
import { Beranda } from "@/components/Beranda";
import { TAHUN } from "@/lib/libur";
import "./beranda.css";

const judul = `KalenderPedia: kalender ${TAHUN} untuk perusahaan`;
const uraian = "Buat kalender dinding atau meja dari logo, warna, dan foto perusahaan Anda. Cetak sebagai PDF atau bagikan lewat link.";
export const metadata: Metadata = {
  title: judul,
  description: uraian,
  openGraph: { title: judul, description: uraian, locale: "id_ID", type: "website" },
};
export default function HalamanDepan() { return <Beranda />; }

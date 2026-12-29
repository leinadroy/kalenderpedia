import type { Metadata } from "next";
import { Archivo, Newsreader, Nunito } from "next/font/google";
import "./globals.css";
import "./halaman.css";

const tegas = Archivo({ subsets: ["latin"], variable: "--f-tegas" });
const klasik = Newsreader({ subsets: ["latin"], variable: "--f-klasik" });
const ramah = Nunito({ subsets: ["latin"], variable: "--f-ramah" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || "http://localhost:3000"),
  title: "KalenderPedia",
  description: "Buat kalender perusahaan dari foto dan identitas Anda sendiri.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${tegas.variable} ${klasik.variable} ${ramah.variable}`}>
      <body>{children}</body>
    </html>
  );
}

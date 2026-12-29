"use client";
import { useEffect, useState } from "react";
import { ambilKalender } from "@/lib/terbit";
import { KalenderOnline } from "./KalenderOnline";

type Hasil = NonNullable<Awaited<ReturnType<typeof ambilKalender>>>;

export function MuatKalender() {
  const [hasil, setHasil] = useState<Hasil | null>(null);
  const [pesan, setPesan] = useState("Memuat kalender…");

  useEffect(() => {
    const slug = location.pathname.split("/").filter(Boolean).pop() ?? "";
    ambilKalender(slug)
      .then((h) => {
        if (!h) return setPesan("Kalender tidak ditemukan. Periksa lagi link-nya.");
        if (h.slug !== slug) history.replaceState(null, "", `/k/${h.slug}${location.search}`);
        document.title = `Kalender ${h.ringan.tahun} ${h.ringan.perusahaan}`;
        setHasil(h);
      })
      .catch(() => setPesan("Kalender gagal dimuat. Muat ulang halaman ini."));
  }, []);

  if (!hasil) return <p className="memuat" role="status">{pesan}</p>;
  return <KalenderOnline ringan={hasil.ringan} penuh={hasil.penuh} cetakAwal={new URLSearchParams(location.search).get("cetak") === "1"} />;
}

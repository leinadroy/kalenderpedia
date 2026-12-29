import type { Metadata } from "next";
import { MuatKalender } from "@/components/MuatKalender";

// Dibuka lewat /k/<slug>. Judul diganti oleh php/k.php.
export const metadata: Metadata = { title: "Kalender" };
export default function Lihat() { return <MuatKalender />; }

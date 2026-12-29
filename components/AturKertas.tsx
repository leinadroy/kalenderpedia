import { type Kalender, ukuranKertas } from "@/lib/kalender";

/** Ukuran kertas untuk dialog cetak browser */
export const AturKertas = ({ k }: { k: Kalender }) => (
  <style>{`@page { size: ${ukuranKertas(k).map((n) => `${n}mm`).join(" ")}; margin: 0; }`}</style>
);

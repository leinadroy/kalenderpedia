import type { Kalender } from "@/lib/kalender";
/** Ukuran kertas untuk dialog cetak browser */
export const AturKertas = ({ k }: { k: Kalender }) => (
  <style>{`@page { size: ${k.ukuran} ${k.bentuk === "meja" ? "landscape" : "portrait"}; margin: 0; }`}</style>
);

import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

export default (fase: string): NextConfig =>
  fase === PHASE_DEVELOPMENT_SERVER
    ? {
        // Saat pengembangan, API dijalankan oleh server bawaan PHP (lihat scripts/dev.mjs)
        rewrites: async () => [
          { source: "/api/:jalur*", destination: `http://127.0.0.1:${process.env.PHP_PORT ?? 8099}/api/:jalur*` },
          { source: "/k/:slug", destination: "/lihat" },
        ],
      }
    : // Tiap halaman jadi folder dengan index.html, supaya /buat terbuka di hosting tanpa aturan tambahan
      { output: "export", trailingSlash: true };

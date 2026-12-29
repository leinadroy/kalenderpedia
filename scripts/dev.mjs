// Menjalankan Next.js dan server PHP bersamaan. Butuh `php` di PATH.
import { spawn } from "node:child_process";
const port = process.env.PHP_PORT ?? "8099";
const opsi = { stdio: "inherit", env: { ...process.env, PHP_PORT: port } };
const anak = [
  spawn("php", ["-S", `127.0.0.1:${port}`, "-t", "php"], opsi),
  spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev"], opsi),
];
const berhenti = (kode) => { anak.forEach((a) => a.kill()); process.exit(kode ?? 0); };
anak[0].on("error", () => { console.error("PHP tidak ditemukan. Pasang PHP 7.4+ dan pastikan ada di PATH."); berhenti(1); });
anak.forEach((a) => a.on("exit", berhenti));
["SIGINT", "SIGTERM"].forEach((s) => process.on(s, () => berhenti(0)));

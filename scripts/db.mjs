// MySQL khusus project untuk pengembangan lokal, memakai program dari XAMPP.
// Pertama kali dijalankan: membuat .mysql-lokal/, database, dan php/konfigurasi.php.
import { execFileSync, spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const BIN = process.env.MYSQL_BIN ?? "C:/xampp/mysql/bin";
const DIR = path.resolve(".mysql-lokal");
const KONFIG = "php/konfigurasi.php";
const PORT = "3399";
const exe = (n) => path.join(BIN, `${n}.exe`);

if (!existsSync(exe("mysqld"))) {
  console.error(`mysqld tidak ditemukan di ${BIN}. Atur MYSQL_BIN atau pakai MySQL sendiri.`);
  process.exit(1);
}

let sandi = null;
if (!existsSync(DIR)) {
  if (existsSync(KONFIG)) {
    console.error(`${KONFIG} sudah ada dan tidak akan ditimpa. Pindahkan dulu kalau mau memakai database ini.`);
    process.exit(1);
  }
  sandi = randomBytes(16).toString("hex");
  try {
    execFileSync(exe("mysql_install_db"), [`--datadir=${DIR}`, `--password=${sandi}`, `--port=${PORT}`], { stdio: "ignore" });
  } catch (e) {
    rmSync(DIR, { recursive: true, force: true });
    throw e;
  }
  writeFileSync(KONFIG, `<?php
// Dibuat oleh scripts/db.mjs untuk pengembangan lokal. Jangan diunggah ke hosting.
return [
    'kunci' => '',
    'db_host' => '127.0.0.1',
    'db_port' => ${PORT},
    'db_nama' => 'kalenderpedia',
    'db_pengguna' => 'root',
    'db_sandi' => '${sandi}',
];
`);
}

const server = spawn(exe("mysqld"), ["--no-defaults", `--datadir=${DIR}`, `--port=${PORT}`, "--bind-address=127.0.0.1", "--console"], { stdio: "inherit" });
server.on("exit", (kode) => process.exit(kode ?? 0));

if (sandi)
  for (let i = 0; i < 30; i++) {
    await new Promise((ok) => setTimeout(ok, 1000));
    try {
      execFileSync(exe("mysql"), ["-h127.0.0.1", `-P${PORT}`, "-uroot", "-e", "CREATE DATABASE IF NOT EXISTS kalenderpedia CHARACTER SET utf8mb4"],
        { stdio: "ignore", env: { ...process.env, MYSQL_PWD: sandi } });
      console.log("Database kalenderpedia siap.");
      break;
    } catch {}
  }

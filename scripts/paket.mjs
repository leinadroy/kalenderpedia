// Menggabungkan hasil build dan PHP menjadi satu zip untuk shared hosting.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { crc32, deflateRawSync } from "node:zlib";

const TUJUAN = "kalenderpedia-hosting.zip";
const daftar = (dir) =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => path.join(e.parentPath, e.name))
    .map((f) => [path.relative(dir, f).split(path.sep).join("/"), f]);

// Data klien dan kunci tidak pernah ikut
const terlarang = (n) => n.startsWith("data/") || n === "konfigurasi.php";
const berkas = [...daftar("out"), ...daftar("php")].filter(([n]) => !terlarang(n));

// Tanggal asli dipakai supaya browser tahu halaman sudah berubah setelah pembaruan
const t = new Date();
const jam = (t.getHours() << 11) | (t.getMinutes() << 5) | (t.getSeconds() >> 1);
const tanggal = ((t.getFullYear() - 1980) << 9) | ((t.getMonth() + 1) << 5) | t.getDate();

const isi = [], pusat = [];
let posisi = 0;
for (const [nama, asal] of berkas) {
  const mentah = readFileSync(asal), padat = deflateRawSync(mentah), n = Buffer.from(nama);
  const umum = Buffer.alloc(26);
  umum.writeUInt16LE(20, 0);
  umum.writeUInt16LE(0x0800, 2);
  umum.writeUInt16LE(8, 4);
  umum.writeUInt16LE(jam, 6);
  umum.writeUInt16LE(tanggal, 8);
  umum.writeUInt32LE(crc32(mentah), 10);
  umum.writeUInt32LE(padat.length, 14);
  umum.writeUInt32LE(mentah.length, 18);
  umum.writeUInt16LE(n.length, 22);
  isi.push(Buffer.from("PK\x03\x04", "latin1"), umum, n, padat);
  const ekor = Buffer.alloc(14);
  ekor.writeUInt32LE((0o100644 << 16) >>> 0, 6);
  ekor.writeUInt32LE(posisi, 10);
  pusat.push(Buffer.from("PK\x01\x02\x14\x03", "latin1"), umum, ekor, n);
  posisi += 30 + n.length + padat.length;
}
const p = Buffer.concat(pusat), akhir = Buffer.alloc(22);
akhir.write("PK\x05\x06", 0, "latin1");
akhir.writeUInt16LE(berkas.length, 8);
akhir.writeUInt16LE(berkas.length, 10);
akhir.writeUInt32LE(p.length, 12);
akhir.writeUInt32LE(posisi, 16);
writeFileSync(TUJUAN, Buffer.concat([...isi, p, akhir]));
console.log(`${TUJUAN}: ${berkas.length} berkas`);

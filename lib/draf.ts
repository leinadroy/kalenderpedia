import type { Kalender } from "./kalender";
import type { Terbit } from "./terbit";

export type Draf = { k: Kalender; palet: string[]; terbit: Terbit | null };
export const PALET = ["#1f4e5f", "#8f1d2c", "#1d5c3a", "#e0a100"];

// Draf disimpan di browser (IndexedDB) karena foto terlalu besar untuk localStorage.
function buka() {
  return new Promise<IDBDatabase>((ok, gagal) => {
    const r = indexedDB.open("kalenderpedia", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("draf");
    r.onsuccess = () => ok(r.result);
    r.onerror = () => gagal(r.error);
  });
}
export async function simpanDraf(nilai: unknown) {
  const db = await buka();
  await new Promise<void>((ok, gagal) => {
    const t = db.transaction("draf", "readwrite");
    t.objectStore("draf").put(nilai, "aktif");
    t.oncomplete = () => ok();
    t.onerror = t.onabort = () => gagal(t.error);
  });
  db.close();
}
export async function ambilDraf<T>(): Promise<T | undefined> {
  const db = await buka();
  const hasil = await new Promise<T | undefined>((ok, gagal) => {
    const r = db.transaction("draf").objectStore("draf").get("aktif");
    r.onsuccess = () => ok(r.result);
    r.onerror = () => gagal(r.error);
  });
  db.close();
  return hasil;
}

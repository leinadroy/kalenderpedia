<?php
/*
 * GET  ?slug=...                       isi kalender
 * POST ?aksi=mulai                     buka sesi unggah, menghasilkan id
 * POST ?aksi=berkas&nama=..&posisi=..  satu potongan gambar (isi mentah)
 * POST ?aksi=selesai                   periksa lalu terbitkan
 *
 * Gambar dikirim per potongan kecil karena shared hosting sering membatasi
 * upload_max_filesize, post_max_size, dan max_file_uploads.
 */
declare(strict_types=1);
require __DIR__ . '/_inti.php';

set_exception_handler(function (Throwable $e): void {
    if ($e instanceof DbGagal) {
        tolak(503, $e->getMessage());
    }
    error_log('KalenderPedia: ' . $e->getMessage());
    tolak(500, 'Server gagal menyimpan. Pastikan folder data bisa ditulis dan ruang hosting masih cukup.');
});

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $slug = is_string($_GET['slug'] ?? null) ? $_GET['slug'] : '';
    $isi = baca_kalender($slug);
    if (!$isi) {
        tolak(404, 'Kalender tidak ditemukan.');
    }
    jawab(200, ['slug' => $isi['slug'], 'versi' => $isi['versi'], 'data' => $isi['data']]);
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    tolak(405, 'Metode tidak didukung.');
}

periksa_kunci();
siapkan_data();
if (($_GET['aksi'] ?? '') === 'mulai') {
    siapkan_tabel();
}

switch ($_GET['aksi'] ?? '') {
    case 'mulai':
        $b = badan_json();
        periksa_token($b);
        foreach (glob(DIR_UNGGAH . '/*', GLOB_ONLYDIR) ?: [] as $lama) {
            if (filemtime($lama) < time() - 7200) {
                hapus_folder($lama);
            }
        }
        $id = bin2hex(random_bytes(16));
        siapkan_folder(DIR_UNGGAH . "/$id");
        jawab(200, ['id' => $id]);

    case 'berkas':
        $dir = folder_sesi();
        $nama = $_GET['nama'] ?? '';
        $posisi = filter_var($_GET['posisi'] ?? '', FILTER_VALIDATE_INT, ['options' => ['min_range' => 0]]);
        if (!is_string($nama) || !preg_match(POLA_BERKAS, $nama) || $posisi === false) {
            tolak(400, 'Potongan gambar tidak valid.');
        }
        $potongan = file_get_contents('php://input');
        if ($potongan === false || $potongan === '') {
            tolak(400, 'Potongan gambar kosong.');
        }
        if ($posisi + strlen($potongan) > MAKS_BERKAS) {
            tolak(413, 'Ada gambar yang terlalu besar.');
        }
        $f = fopen("$dir/$nama", 'c+b');
        if (!$f) {
            throw new RuntimeException('Tidak bisa menulis gambar');
        }
        flock($f, LOCK_EX);
        if (fstat($f)['size'] < $posisi) {
            tolak(409, 'Urutan unggahan terputus. Coba terbitkan lagi.');
        }
        // Potongan yang dikirim ulang menimpa sisa percobaan sebelumnya
        ftruncate($f, $posisi);
        fseek($f, $posisi);
        if (fwrite($f, $potongan) !== strlen($potongan) || !fclose($f)) {
            throw new RuntimeException('Gambar tidak tertulis utuh');
        }
        jawab(200, ['ok' => true]);

    case 'selesai':
        $dir = folder_sesi();
        $b = badan_json();
        if (!is_array($b['data'] ?? null)) {
            tolak(400, 'Data kalender tidak valid.');
        }
        $ada = [];
        foreach (array_diff(scandir($dir) ?: [], ['.', '..']) as $n) {
            $info = @getimagesize("$dir/$n");
            if (!$info || $info[2] !== (substr($n, -4) === '.png' ? IMAGETYPE_PNG : IMAGETYPE_JPEG)) {
                tolak(400, 'Format gambar tidak valid.');
            }
            $ada[$n] = true;
        }
        $data = rapikan($b['data'], $ada);
        if ($data['perusahaan'] === '') {
            tolak(400, 'Nama perusahaan wajib diisi.');
        }
        jawab(200, terbitkan($dir, $data, $b));

    default:
        tolak(400, 'Aksi tidak dikenal.');
}

function periksa_kunci(): void
{
    $kunci = (string) (konfigurasi()['kunci'] ?? '');
    if ($kunci === '' && PHP_SAPI === 'cli-server') {
        return; // server pengembangan lokal
    }
    if (strlen($kunci) < 16) {
        tolak(503, 'Penerbitan belum aktif: isi kunci minimal 16 karakter di konfigurasi.php.');
    }
    $diberi = rawurldecode((string) ($_SERVER['HTTP_X_KUNCI'] ?? ''));
    if (!hash_equals($kunci, $diberi)) {
        if ($diberi !== '') {
            usleep(700000);
        }
        tolak(401, $diberi === '' ? 'Masukkan kunci penerbit untuk melanjutkan.' : 'Kunci penerbit salah.');
    }
}

function badan_json(): array
{
    $b = json_decode((string) file_get_contents('php://input'), true);
    if (!is_array($b)) {
        tolak(400, 'Data kalender tidak valid.');
    }
    return $b;
}

function folder_sesi(): string
{
    $id = (string) ($_SERVER['HTTP_X_UNGGAH'] ?? '');
    if (!preg_match('/^[0-9a-f]{32}$/D', $id) || !is_dir(DIR_UNGGAH . "/$id")) {
        tolak(410, 'Sesi unggah sudah berakhir. Coba terbitkan lagi.');
    }
    return DIR_UNGGAH . "/$id";
}

/** Slug kalender lama yang boleh ditimpa, atau null kalau harus dibuat baru */
function periksa_token(array $b): ?string
{
    $slug = is_string($b['slug'] ?? null) ? $b['slug'] : '';
    $token = is_string($b['token'] ?? null) ? $b['token'] : '';
    $isi = $slug === '' ? null : baca_kalender($slug);
    if (!$isi) {
        return null;
    }
    if (!hash_equals($isi['token_hash'], hash('sha256', $token))) {
        tolak(403, 'Kalender ini tidak bisa diubah dari browser ini.');
    }
    return $isi['slug'];
}

function teks($v, int $maks): string
{
    return is_string($v) && preg_match('/^.{0,' . $maks . '}/us', $v, $m) ? trim($m[0]) : '';
}

function pilihan($v, array $boleh): string
{
    return in_array($v, $boleh, true) ? $v : $boleh[0];
}

function rapikan(array $m, array $ada): array
{
    $persen = function ($v): float {
        return is_numeric($v) ? min(100.0, max(0.0, (float) $v)) : 50.0;
    };
    $foto = [];
    for ($i = 0; $i < 13; $i++) {
        $f = $m['foto'][$i] ?? null;
        $foto[] = isset($ada["$i.jpg"], $ada["$i-web.jpg"])
            ? ['src' => '', 'x' => $persen($f['x'] ?? null), 'y' => $persen($f['y'] ?? null)]
            : null;
    }
    $penting = [];
    foreach (array_slice(is_array($m['penting'] ?? null) ? $m['penting'] : [], 0, 40) as $p) {
        $tgl = is_array($p) ? teks($p['tanggal'] ?? '', 10) : '';
        $nama = is_array($p) ? teks($p['nama'] ?? '', 60) : '';
        if ($nama !== '' && preg_match('/^\d{4}-\d\d-\d\d$/D', $tgl)) {
            $penting[] = ['tanggal' => $tgl, 'nama' => $nama];
        }
    }
    $warna = $m['warna'] ?? '';
    $ukuran = ['dinding' => ['A3', 'A4', '32x48'], 'mendatar' => ['A3', 'A4'], 'meja' => ['A5', 'A4']];
    $bentuk = pilihan($m['bentuk'] ?? '', array_keys($ukuran));
    return [
        'tahun' => TAHUN,
        'perusahaan' => teks($m['perusahaan'] ?? '', 60),
        'slogan' => teks($m['slogan'] ?? '', 90),
        'alamat' => teks($m['alamat'] ?? '', 90),
        'telepon' => teks($m['telepon'] ?? '', 30),
        'web' => teks($m['web'] ?? '', 60),
        'email' => teks($m['email'] ?? '', 60),
        'warna' => is_string($warna) && preg_match('/^#[0-9a-f]{6}$/iD', $warna) ? $warna : '#1f4e5f',
        'font' => pilihan($m['font'] ?? '', ['tegas', 'klasik', 'ramah']),
        'logo' => isset($ada['logo.png']) ? 'logo.png' : null,
        'latarLogo' => pilihan($m['latarLogo'] ?? '', ['putih', 'warna']),
        'foto' => $foto,
        'penting' => $penting,
        'ukuran' => pilihan($m['ukuran'] ?? '', $ukuran[$bentuk]),
        'bentuk' => $bentuk,
        'jilid' => ($m['jilid'] ?? false) === true,
        'pasaran' => ($m['pasaran'] ?? true) !== false,
        'cuti' => ($m['cuti'] ?? true) !== false,
    ];
}

function terbitkan(string $dir, array $data, array $b): array
{
    $lama = periksa_token($b);
    $versi = bin2hex(random_bytes(5));
    $json = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    $dasar = trim((string) preg_replace('/[^a-z0-9]+/', '-', strtolower($data['perusahaan'])), '-');
    $dasar = ($dasar === '' ? 'kalender' : $dasar) . '-' . TAHUN;
    $token = $lama !== null ? $b['token'] : bin2hex(random_bytes(24));
    $versiLama = $lama !== null ? baca_kalender($lama)['versi'] : null;
    $tujuan = null;

    db()->beginTransaction();
    try {
        if ($lama === null) {
            $q = db()->prepare('INSERT INTO kalender (slug, perusahaan, tahun, versi, token_hash, data) VALUES (?, ?, ?, ?, ?, ?)');
            $slug = simpan_di_slug($dasar, null, function (string $s) use ($q, $data, $versi, $token, $json): void {
                $q->execute([$s, $data['perusahaan'], TAHUN, $versi, hash('sha256', $token), $json]);
            });
        } else {
            $q = db()->prepare('UPDATE kalender SET slug = ?, perusahaan = ?, tahun = ?, versi = ?, data = ?, diubah = NOW() WHERE slug = ?');
            $simpan = function (string $s) use ($q, $data, $versi, $json, $lama): void {
                $q->execute([$s, $data['perusahaan'], TAHUN, $versi, $json, $lama]);
            };
            if (preg_match('/^' . preg_quote($dasar, '/') . '(-[0-9a-f]{6})?$/D', $lama)) {
                $simpan($slug = $lama); // namanya tidak berubah, jadi link-nya juga tetap
            } else {
                $slug = simpan_di_slug($dasar, $lama, $simpan);
                db()->prepare('DELETE FROM alamat_lama WHERE slug = ?')->execute([$slug]);
                db()->prepare('UPDATE alamat_lama SET kini = ? WHERE kini = ?')->execute([$slug, $lama]);
                db()->prepare('INSERT INTO alamat_lama (slug, kini) VALUES (?, ?)')->execute([$lama, $slug]);
            }
        }
        $tujuan = pindahkan_foto($dir, $slug, $versi);
        db()->commit();
    } catch (Throwable $e) {
        if (db()->inTransaction()) {
            db()->rollBack();
        }
        if ($tujuan !== null) {
            hapus_folder($tujuan);
        }
        throw $e;
    }
    // Foto versi lama baru dihapus setelah database berhasil diubah
    if ($lama !== null) {
        hapus_folder(DIR_FOTO . "/$lama/$versiLama");
        if ($slug !== $lama) {
            @rmdir(DIR_FOTO . "/$lama");
        }
    }
    return ['slug' => $slug, 'token' => $token];
}

/** Simpan di $dasar, atau di $dasar-<acak> kalau alamat itu dipakai (atau pernah dipakai) kalender lain */
function simpan_di_slug(string $dasar, ?string $milik, callable $simpan): string
{
    $q = db()->prepare('SELECT kini FROM alamat_lama WHERE slug = ?');
    $slug = $dasar;
    for ($coba = 0; $coba < 6; $coba++) {
        $q->execute([$slug]);
        $kini = $q->fetchColumn();
        if ($kini === false || $kini === $milik) {
            try {
                $simpan($slug);
                return $slug;
            } catch (PDOException $e) {
                if (($e->errorInfo[1] ?? 0) !== 1062) { // 1062 = alamat sudah dipakai
                    throw $e;
                }
            }
        }
        $slug = $dasar . '-' . bin2hex(random_bytes(3));
    }
    throw new RuntimeException('Tidak menemukan alamat yang kosong');
}

function pindahkan_foto(string $dir, string $slug, string $versi): string
{
    siapkan_folder(DIR_FOTO . "/$slug");
    $tujuan = DIR_FOTO . "/$slug/$versi";
    if (!rename($dir, $tujuan)) {
        throw new RuntimeException('Foto tidak bisa dipindahkan');
    }
    return $tujuan;
}

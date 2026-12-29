<?php
// Fungsi bersama. Berkas ini tidak menghasilkan apa pun kalau dibuka langsung.
declare(strict_types=1);
ini_set('display_errors', '0');

const TAHUN = 2027;
const MAKS_BERKAS = 12 * 1024 * 1024;
const POLA_SLUG = '/^[a-z0-9]+(-[a-z0-9]+)*$/D';
const POLA_BERKAS = '/^(logo\.png|(1[0-2]|\d)(-web)?\.jpg)$/D';
const POLA_VERSI = '/^[0-9a-f]{10}$/D';

define('AKAR', dirname(__DIR__));
define('DIR_DATA', AKAR . '/data');
define('DIR_FOTO', DIR_DATA . '/foto');
define('DIR_UNGGAH', DIR_DATA . '/unggah');

function jawab(int $status, array $isi): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($isi, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function tolak(int $status, string $pesan): void
{
    jawab($status, ['pesan' => $pesan]);
}

function siapkan_folder(string $dir): void
{
    if (!is_dir($dir) && !@mkdir($dir, 0755, true) && !is_dir($dir)) {
        throw new RuntimeException("Tidak bisa membuat folder $dir");
    }
}

function siapkan_data(): void
{
    siapkan_folder(DIR_FOTO);
    siapkan_folder(DIR_UNGGAH);
    $h = DIR_DATA . '/.htaccess';
    if (!is_file($h)) {
        file_put_contents($h, "Require all denied\n");
    }
}

function hapus_folder(string $dir): void
{
    if (!is_dir($dir)) {
        return;
    }
    foreach (array_diff(scandir($dir) ?: [], ['.', '..']) as $n) {
        @unlink("$dir/$n");
    }
    @rmdir($dir);
}

function konfigurasi(): array
{
    static $k = null;
    if ($k === null) {
        $f = AKAR . '/konfigurasi.php';
        $k = is_file($f) ? require $f : [];
        $k = is_array($k) ? $k : [];
    }
    return $k;
}

function db(): PDO
{
    static $db = null;
    if ($db === null) {
        $k = konfigurasi() + ['db_host' => 'localhost', 'db_port' => 3306, 'db_nama' => '', 'db_pengguna' => '', 'db_sandi' => ''];
        try {
            $db = new PDO(
                sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $k['db_host'], $k['db_port'], $k['db_nama']),
                $k['db_pengguna'],
                $k['db_sandi'],
                [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_EMULATE_PREPARES => false, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]
            );
        } catch (PDOException $e) {
            // Pesan asli bisa memuat nama pengguna, jadi hanya masuk log
            error_log('KalenderPedia DB: ' . $e->getMessage());
            throw new DbGagal();
        }
    }
    return $db;
}

class DbGagal extends RuntimeException
{
    protected $message = 'Database tidak bisa dihubungi. Periksa pengaturan MySQL di konfigurasi.php.';
}

function siapkan_tabel(): void
{
    db()->exec("CREATE TABLE IF NOT EXISTS kalender (
        slug VARCHAR(90) NOT NULL PRIMARY KEY,
        perusahaan VARCHAR(60) NOT NULL,
        tahun SMALLINT UNSIGNED NOT NULL,
        versi CHAR(10) NOT NULL,
        token_hash CHAR(64) NOT NULL,
        data MEDIUMTEXT NOT NULL,
        dibuat TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        diubah DATETIME NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    // Alamat sebelum nama perusahaan diganti, supaya link yang sudah dibagikan tetap jalan
    db()->exec("CREATE TABLE IF NOT EXISTS alamat_lama (
        slug VARCHAR(90) NOT NULL PRIMARY KEY,
        kini VARCHAR(90) NOT NULL,
        KEY kini (kini)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
}

/** Isi `slug` pada hasil adalah alamat terbaru, bisa berbeda dari yang diminta */
function baca_kalender(string $slug): ?array
{
    if (!preg_match(POLA_SLUG, $slug)) {
        return null;
    }
    try {
        $q = db()->prepare('SELECT slug, versi, token_hash, data FROM kalender WHERE slug = ?');
        $q->execute([$slug]);
        $b = $q->fetch();
        if (!$b) {
            $q = db()->prepare('SELECT k.slug, k.versi, k.token_hash, k.data FROM alamat_lama a JOIN kalender k ON k.slug = a.kini WHERE a.slug = ?');
            $q->execute([$slug]);
            $b = $q->fetch();
        }
    } catch (PDOException $e) {
        if ($e->getCode() === '42S02') {
            return null; // tabel belum dibuat: belum ada kalender yang terbit
        }
        throw $e;
    }
    if (!$b) {
        return null;
    }
    $b['data'] = json_decode($b['data'], true);
    return $b;
}

function url_foto(string $slug, string $file, string $versi): string
{
    return '/api/foto.php?' . http_build_query(['slug' => $slug, 'file' => $file, 'v' => $versi]);
}

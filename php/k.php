<?php
// Halaman /k/<slug>: lihat/index.html dengan judul dan pratinjau link milik perusahaan.
declare(strict_types=1);
require __DIR__ . '/api/_inti.php';

$slug = is_string($_GET['slug'] ?? null) ? $_GET['slug'] : '';
header('Content-Type: text/html; charset=utf-8');
try {
    $isi = baca_kalender($slug);
} catch (Throwable $e) {
    error_log('KalenderPedia: ' . $e->getMessage());
    http_response_code(503);
    exit('Kalender sedang tidak bisa dibuka. Coba lagi beberapa saat.');
}
header('X-Content-Type-Options: nosniff');
if (!$isi) {
    http_response_code(404);
    readfile(__DIR__ . '/404.html');
    exit;
}
header('Cache-Control: no-cache');
if ($isi['slug'] !== $slug) {
    // Nama perusahaan sudah diganti: arahkan link lama ke alamat barunya
    header("Location: /k/{$isi['slug']}" . (($_GET['cetak'] ?? '') === '1' ? '?cetak=1' : ''), true, 302);
    exit;
}

$k = $isi['data'];
$e = function (string $s): string {
    return htmlspecialchars($s, ENT_QUOTES, 'UTF-8');
};
$judul = "Kalender {$k['tahun']} {$k['perusahaan']}";
$uraian = $k['slogan'] !== '' ? $k['slogan'] : $judul;
$meta = '<title>' . $e($judul) . '</title>'
    . '<meta name="description" content="' . $e($uraian) . '"/>'
    . '<meta property="og:title" content="' . $e($judul) . '"/>'
    . '<meta property="og:description" content="' . $e($uraian) . '"/>';

$host = (string) ($_SERVER['HTTP_HOST'] ?? '');
$gambar = $k['logo'] ? 'logo.png' : null;
foreach ($k['foto'] as $i => $f) {
    if ($f) {
        $gambar = "$i-web.jpg";
        break;
    }
}
if ($gambar && preg_match('/^[a-z0-9.-]+(:\d+)?$/iD', $host)) {
    $aman = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
    $meta .= '<meta property="og:image" content="' . $e(($aman ? 'https' : 'http') . "://$host" . url_foto($slug, $gambar, $isi['versi'])) . '"/>';
}
$html = (string) preg_replace('~<meta name="description"[^>]*>~', '', (string) file_get_contents(__DIR__ . '/lihat/index.html'), 1);
echo preg_replace_callback('~<title>.*?</title>~s', function () use ($meta): string {
    return $meta;
}, $html, 1);

<?php
declare(strict_types=1);
require __DIR__ . '/_inti.php';

$slug = $_GET['slug'] ?? '';
$file = $_GET['file'] ?? '';
$versi = $_GET['v'] ?? '';
$ok = is_string($slug) && is_string($file) && is_string($versi)
    && preg_match(POLA_SLUG, $slug) && preg_match(POLA_BERKAS, $file) && preg_match(POLA_VERSI, $versi);
$jalur = $ok ? DIR_FOTO . "/$slug/$versi/$file" : '';
if (!$ok || !is_file($jalur)) {
    http_response_code(404);
    exit;
}
header('Content-Type: ' . (substr($file, -4) === '.png' ? 'image/png' : 'image/jpeg'));
header('Content-Length: ' . filesize($jalur));
header('Cache-Control: public, max-age=31536000, immutable');
header('X-Content-Type-Options: nosniff');
readfile($jalur);

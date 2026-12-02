<?php
/**
 * API Upload Gambar Barcode QRIS Merchant (PHP Backend - Secured)
 * Menyimpan file gambar ke folder assets/img/
 * Melindungi dari upload file berbahaya (SVG XSS / PHP webshell)
 */

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

if (isset($_SESSION['role']) && stripos($_SESSION['role'], 'admin') === false) {
    echo json_encode([
        "success" => false,
        "message" => "Akses ditolak: Hanya Admin yang dapat mengubah barcode QRIS merchant."
    ]);
    exit;
}

$targetDir = __DIR__ . "/../assets/img/";
if (!is_dir($targetDir)) {
    mkdir($targetDir, 0755, true);
}

if (!isset($_FILES['qris_image']) || $_FILES['qris_image']['error'] !== UPLOAD_ERR_OK) {
    echo json_encode([
        "success" => false, 
        "message" => "Tidak ada berkas gambar yang diunggah atau terjadi kesalahan upload."
    ]);
    exit;
}

$fileTmp  = $_FILES['qris_image']['tmp_name'];
$fileName = $_FILES['qris_image']['name'];
$fileSize = $_FILES['qris_image']['size'];
$fileExt  = strtolower(pathinfo($fileName, PATHINFO_EXTENSION));

// 1. Batasi ukuran maksimum 3MB
if ($fileSize > 3 * 1024 * 1024) {
    echo json_encode([
        "success" => false,
        "message" => "Ukuran file terlalu besar. Maksimum 3 MB."
    ]);
    exit;
}

// 2. Hanya izinkan format raster aman (PNG, JPG, JPEG, WEBP). Hapus SVG untuk cegah Stored XSS!
$allowedExts = ['png', 'jpg', 'jpeg', 'webp'];
if (!in_array($fileExt, $allowedExts)) {
    echo json_encode([
        "success" => false,
        "message" => "Format file tidak diizinkan! Hanya gunakan format PNG, JPG, JPEG, atau WebP demi keamanan."
    ]);
    exit;
}

// 3. Validasi isi berkas nyata sebagai gambar
$imgInfo = @getimagesize($fileTmp);
if ($imgInfo === false) {
    echo json_encode([
        "success" => false,
        "message" => "Berkas yang diunggah bukan file gambar valid."
    ]);
    exit;
}

// Simpan nama file terstandarisasi
$newFileName = "qris_merchant_zettcoffee." . $fileExt;
$destination = $targetDir . $newFileName;

if (move_uploaded_file($fileTmp, $destination)) {
    $relativeUrl = "../assets/img/" . $newFileName . "?v=" . time();
    echo json_encode([
        "success" => true,
        "message" => "Foto barcode QRIS resmi berhasil diperbarui di server.",
        "image_url" => $relativeUrl
    ]);
} else {
    echo json_encode([
        "success" => false,
        "message" => "Gagal memindahkan file yang diunggah ke folder penyimpanan."
    ]);
}

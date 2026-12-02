<?php
/**
 * Konfigurasi Koneksi Database MySQL (XAMPP / cPanel / Hosting)
 * Sistem Point of Sales (POS Kasir Toko)
 */

// Opsional: Muat konfigurasi lokal/hosting dari config/env.php jika tersedia (tidak di-commit ke Git)
$envFile = __DIR__ . '/env.php';
$localEnv = file_exists($envFile) ? (require $envFile) : [];
if (!is_array($localEnv)) {
    $localEnv = [];
}

// Konfigurasi Database (Sesuaikan dengan data dari Hostinger / cPanel atau config/env.php)
$host        = $localEnv['DB_HOST'] ?? (getenv('DB_HOST') ?: "localhost");
$username    = $localEnv['DB_USER'] ?? (getenv('DB_USER') ?: "root");
$password    = $localEnv['DB_PASS'] ?? (getenv('DB_PASS') !== false ? getenv('DB_PASS') : "");
$primary_db  = $localEnv['DB_NAME'] ?? (getenv('DB_NAME') ?: "db_kasir");
$fallback_db = $localEnv['DB_FALLBACK'] ?? "pos_toko";

$pdo = null;
$active_db = null;
$db_error = null;

try {
    // 1. Coba koneksi ke database utama
    $pdo = new PDO("mysql:host={$host};dbname={$primary_db};charset=utf8mb4", $username, $password, [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ]);
    $active_db = $primary_db;
} catch (PDOException $e1) {
    try {
        // 2. Fallback ke database cadangan
        $pdo = new PDO("mysql:host={$host};dbname={$fallback_db};charset=utf8mb4", $username, $password, [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ]);
        $active_db = $fallback_db;
    } catch (PDOException $e2) {
        $pdo = null;
        $db_error = $e2->getMessage();
    }
}

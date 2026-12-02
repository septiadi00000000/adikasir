<?php
/**
 * API Import & Sinkronisasi Master Produk via CSV / Excel / JSON (MySQL Backend)
 * Sistem ala Ritel/Minimarket (Alfamart/Indomaret)
 * 
 * Mendukung 2 metode:
 * 1. Upload File CSV melalui multipart/form-data ($_FILES['file'])
 * 2. Kirim JSON Array parsed dari Excel SheetJS via php://input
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
        "message" => "Akses ditolak: Hanya Admin yang dapat melakukan import master produk."
    ]);
    exit;
}

require_once __DIR__ . "/../config/database.php";

if (!$pdo) {
    echo json_encode([
        "success" => false, 
        "message" => "Koneksi database MySQL gagal. Periksa config/database.php"
    ]);
    exit;
}

$mode = $_POST['mode'] ?? $_GET['mode'] ?? 'upsert'; // 'upsert' atau 'replace'
$productsToProcess = [];

// 1. Parsing jika dikirim via File Upload (CSV)
if (isset($_FILES['file']) && $_FILES['file']['error'] === UPLOAD_ERR_OK) {
    $tmpPath = $_FILES['file']['tmp_name'];
    $handle = fopen($tmpPath, "r");
    if ($handle !== FALSE) {
        $header = fgetcsv($handle, 1000, ",");
        if ($header) {
            // Normalisasi header
            $cleanHeader = array_map(function($h) {
                return strtolower(preg_replace('/[^a-zA-Z0-9]/', '', $h));
            }, $header);

            while (($data = fgetcsv($handle, 1000, ",")) !== FALSE) {
                if (count($data) >= 2) {
                    $row = [];
                    foreach ($cleanHeader as $idx => $key) {
                        $row[$key] = $data[$idx] ?? '';
                    }
                    $productsToProcess[] = $row;
                }
            }
        }
        fclose($handle);
    }
} else {
    // 2. Parsing jika dikirim via JSON Body (SheetJS / AJAX payload)
    $rawInput = file_get_contents("php://input");
    $json = json_decode($rawInput, true);
    if ($json && is_array($json)) {
        if (isset($json['products']) && is_array($json['products'])) {
            $productsToProcess = $json['products'];
            if (isset($json['mode'])) $mode = $json['mode'];
        } else {
            $productsToProcess = $json;
        }
    }
}

if (empty($productsToProcess)) {
    echo json_encode([
        "success" => false, 
        "message" => "Tidak ada data produk yang terbaca. Pastikan format CSV/Excel sesuai template."
    ]);
    exit;
}

try {
    $pdo->beginTransaction();

    // Cache kategori yang ada
    $catStmt = $pdo->query("SELECT id, LOWER(name) AS name_lower FROM categories");
    $existingCats = [];
    while ($c = $catStmt->fetch()) {
        $existingCats[$c['name_lower']] = (int)$c['id'];
    }

    $insertCatStmt = $pdo->prepare("INSERT INTO categories (name, slug, icon) VALUES (:name, :slug, '☕')");

    // Jika mode 'replace', bersihkan produk lama
    if ($mode === 'replace') {
        // Nonaktifkan FK checks jika perlu atau hapus relasi
        $pdo->exec("DELETE FROM products");
    }

    $upsertStmt = $pdo->prepare("
        INSERT INTO products (sku, barcode, name, category_id, cost_price, selling_price, stock, min_stock, image)
        VALUES (:sku, :barcode, :name, :category_id, :cost_price, :selling_price, :stock, :min_stock, :image)
        ON DUPLICATE KEY UPDATE
            barcode = VALUES(barcode),
            name = VALUES(name),
            category_id = VALUES(category_id),
            cost_price = VALUES(cost_price),
            selling_price = VALUES(selling_price),
            stock = VALUES(stock),
            min_stock = VALUES(min_stock),
            image = IF(VALUES(image) != '', VALUES(image), image)
    ");

    $processedCount = 0;
    $errors = [];

    foreach ($productsToProcess as $idx => $item) {
        $sku = trim($item['sku'] ?? '');
        $name = trim($item['name'] ?? $item['namaproduk'] ?? '');
        if (empty($sku) || empty($name)) {
            continue; // Lewati baris kosong
        }

        $barcode = trim($item['barcode'] ?? '');
        $catName = trim($item['categoryname'] ?? $item['kategori'] ?? $item['category'] ?? 'Coffee');
        $catLower = strtolower($catName);

        // Cari atau buat kategori jika belum ada
        if (!isset($existingCats[$catLower])) {
            $slug = strtolower(preg_replace('/[^a-zA-Z0-9]+/', '-', $catName));
            $insertCatStmt->execute(['name' => $catName, 'slug' => $slug]);
            $newCatId = (int)$pdo->lastInsertId();
            $existingCats[$catLower] = $newCatId;
        }
        $categoryId = $existingCats[$catLower];

        $costPrice = floatval(preg_replace('/[^0-9.]/', '', $item['costprice'] ?? $item['hargamodal'] ?? 0));
        $sellingPrice = floatval(preg_replace('/[^0-9.]/', '', $item['sellingprice'] ?? $item['hargajual'] ?? 0));
        $stock = intval($item['stock'] ?? $item['stok'] ?? 0);
        $minStock = intval($item['minstock'] ?? $item['stokminimum'] ?? 5);
        $image = trim($item['image'] ?? $item['gambar'] ?? '');

        $upsertStmt->execute([
            'sku' => $sku,
            'barcode' => $barcode,
            'name' => $name,
            'category_id' => $categoryId,
            'cost_price' => $costPrice,
            'selling_price' => $sellingPrice,
            'stock' => $stock,
            'min_stock' => $minStock,
            'image' => $image
        ]);
        $processedCount++;
    }

    $pdo->commit();

    echo json_encode([
        "success" => true,
        "mode" => $mode,
        "processed" => $processedCount,
        "message" => "Berhasil menyinkronkan {$processedCount} produk dari file ke database."
    ]);

} catch (Exception $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    echo json_encode([
        "success" => false,
        "message" => "Gagal memproses import data: " . $e->getMessage()
    ]);
}

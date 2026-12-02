<?php
/**
 * API CRUD Master Produk (MySQL Backend)
 * Mendukung GET (ambil semua), POST (tambah/update), dan DELETE
 */

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once __DIR__ . "/../config/database.php";

if (!$pdo) {
    echo json_encode(["success" => false, "message" => "Koneksi database MySQL gagal."]);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'];

// 1. GET: Ambil seluruh daftar produk beserta nama kategorinya
if ($method === 'GET') {
    try {
        $stmt = $pdo->query("
            SELECT p.id, p.category_id, c.name AS category_name, p.sku, p.barcode, 
                   p.name, p.cost_price, p.selling_price, p.stock, p.min_stock, p.image 
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            ORDER BY p.id DESC
        ");
        $products = $stmt->fetchAll();
        echo json_encode(["success" => true, "data" => $products]);
    } catch (Exception $e) {
        echo json_encode(["success" => false, "message" => $e->getMessage()]);
    }
    exit;
}

// 2. POST: Tambah produk baru atau Update produk yang ada (Admin Only)
if ($method === 'POST') {
    if (isset($_SESSION['role']) && stripos($_SESSION['role'], 'admin') === false) {
        echo json_encode(["success" => false, "message" => "Akses ditolak: Hanya Admin yang dapat menambah atau mengubah produk."]);
        exit;
    }
    $input = json_decode(file_get_contents("php://input"), true);
    $id = isset($input['id']) ? intval($input['id']) : null;
    $sku = trim($input['sku'] ?? '');
    $barcode = trim($input['barcode'] ?? '');
    $name = trim($input['name'] ?? '');
    $category_id = isset($input['category_id']) ? intval($input['category_id']) : 1;
    $cost_price = floatval($input['cost_price'] ?? 0);
    $selling_price = floatval($input['selling_price'] ?? 0);
    $stock = intval($input['stock'] ?? 0);
    $min_stock = intval($input['min_stock'] ?? 5);
    $image = trim($input['image'] ?? '');

    if (empty($sku) || empty($name)) {
        echo json_encode(["success" => false, "message" => "SKU dan Nama Produk wajib diisi."]);
        exit;
    }

    try {
        if ($id) {
            // Update
            $sql = "UPDATE products SET sku = :sku, barcode = :barcode, name = :name, 
                           category_id = :cat, cost_price = :cost, selling_price = :sell, 
                           stock = :stock, min_stock = :min_stock, image = :img 
                    WHERE id = :id";
            $stmt = $pdo->prepare($sql);
            $stmt->execute([
                'sku' => $sku, 'barcode' => $barcode, 'name' => $name, 'cat' => $category_id,
                'cost' => $cost_price, 'sell' => $selling_price, 'stock' => $stock, 
                'min_stock' => $min_stock, 'img' => $image, 'id' => $id
            ]);
            echo json_encode(["success" => true, "message" => "Produk berhasil diperbarui."]);
        } else {
            // Insert
            $sql = "INSERT INTO products (sku, barcode, name, category_id, cost_price, selling_price, stock, min_stock, image) 
                    VALUES (:sku, :barcode, :name, :cat, :cost, :sell, :stock, :min_stock, :img)";
            $stmt = $pdo->prepare($sql);
            $stmt->execute([
                'sku' => $sku, 'barcode' => $barcode, 'name' => $name, 'cat' => $category_id,
                'cost' => $cost_price, 'sell' => $selling_price, 'stock' => $stock, 
                'min_stock' => $min_stock, 'img' => $image
            ]);
            echo json_encode(["success" => true, "message" => "Produk baru berhasil disimpan ke database."]);
        }
    } catch (Exception $e) {
        echo json_encode(["success" => false, "message" => $e->getMessage()]);
    }
    exit;
}

// 3. DELETE: Hapus produk berdasarkan ID (Admin Only)
if ($method === 'DELETE') {
    if (isset($_SESSION['role']) && stripos($_SESSION['role'], 'admin') === false) {
        echo json_encode(["success" => false, "message" => "Akses ditolak: Hanya Admin yang dapat menghapus produk."]);
        exit;
    }
    $id = isset($_GET['id']) ? intval($_GET['id']) : 0;
    if ($id <= 0) {
        echo json_encode(["success" => false, "message" => "ID Produk tidak valid."]);
        exit;
    }

    try {
        $stmt = $pdo->prepare("DELETE FROM products WHERE id = :id");
        $stmt->execute(['id' => $id]);
        echo json_encode(["success" => true, "message" => "Produk berhasil dihapus dari database."]);
    } catch (Exception $e) {
        echo json_encode(["success" => false, "message" => $e->getMessage()]);
    }
    exit;
}

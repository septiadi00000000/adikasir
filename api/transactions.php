<?php
/**
 * API Transaksi Kasir, Detail & Fitur Void (MySQL Backend)
 * Mendukung:
 * - GET: Ambil daftar riwayat transaksi lengkap
 * - POST: Simpan transaksi baru & potong stok
 * - POST (action=void): Batalkan transaksi & kembalikan stok produk (membutuhkan password Admin)
 */

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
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

// 1. GET: Ambil daftar riwayat transaksi beserta detail itemnya
if ($method === 'GET') {
    try {
        $stmt = $pdo->query("
            SELECT t.id, t.invoice, t.user_id, COALESCE(u.full_name, 'Kasir') AS user_name, COALESCE(u.role, 'Kasir') AS user_role,
                   COALESCE(t.customer_name, 'Pelanggan Umum') AS customer_name,
                   COALESCE(t.order_type, 'Dine-In') AS order_type,
                   COALESCE(t.table_number, '-') AS table_number,
                   t.subtotal, t.tax, t.discount, t.total_amount, t.cash_tendered, 
                   t.change_due, t.payment_method,
                   COALESCE(t.status, 'Selesai') AS status,
                   t.void_reason, t.voided_at, t.created_at
            FROM transactions t
            LEFT JOIN users u ON t.user_id = u.id
            ORDER BY t.created_at DESC
        ");
        $transactions = $stmt->fetchAll();

        // Ambil item details untuk tiap transaksi
        foreach ($transactions as &$trx) {
            $detStmt = $pdo->prepare("
                SELECT td.id, td.product_id, COALESCE(p.name, 'Item') AS name, 
                       td.quantity AS qty, 
                       COALESCE(td.cost_price, 0) AS cost_price,
                       td.unit_price AS price, td.subtotal
                FROM transaction_details td
                LEFT JOIN products p ON td.product_id = p.id
                WHERE td.transaction_id = :tid
            ");
            $detStmt->execute(['tid' => $trx['id']]);
            $trx['items'] = $detStmt->fetchAll();
        }

        echo json_encode(["success" => true, "data" => $transactions]);
    } catch (Exception $e) {
        echo json_encode(["success" => false, "message" => $e->getMessage()]);
    }
    exit;
}

// 2. POST: Simpan transaksi baru ATAU Void transaksi
if ($method === 'POST') {
    $input = json_decode(file_get_contents("php://input"), true);
    if (!is_array($input)) {
        $input = $_POST;
    }

    $action = $input['action'] ?? $_GET['action'] ?? 'create';

    // =========================================================================
    // AKSI VOID / BATALKAN TRANSAKSI (DENGAN SUPERVISOR PIN/PASSWORD)
    // =========================================================================
    if ($action === 'void') {
        $trxId    = intval($input['transaction_id'] ?? $input['id'] ?? 0);
        $reason   = trim($input['reason'] ?? 'Permintaan Pelanggan');
        $adminPass = trim($input['admin_password'] ?? '');

        if ($trxId <= 0) {
            echo json_encode(["success" => false, "message" => "ID Transaksi tidak valid."]);
            exit;
        }

        if (empty($adminPass)) {
            echo json_encode(["success" => false, "message" => "Password / PIN Otorisasi Admin wajib diisi untuk melakukan Void."]);
            exit;
        }

        try {
            // Verifikasi Password Admin menggunakan bcrypt hash (password_verify)
            $adminStmt = $pdo->prepare("SELECT id, password FROM users WHERE LOWER(role) = 'admin'");
            $adminStmt->execute();
            $admins = $adminStmt->fetchAll();

            $isAuthValid = false;
            if (!empty($admins)) {
                foreach ($admins as $admin) {
                    if (password_verify($adminPass, $admin['password'])) {
                        $isAuthValid = true;
                        break;
                    }
                }
            } else if ($adminPass === 'admin123') {
                $isAuthValid = true;
            }

            if (!$isAuthValid) {
                echo json_encode(["success" => false, "message" => "Otorisasi gagal! Password Admin salah."]);
                exit;
            }

            $pdo->beginTransaction();

            // Cek status transaksi saat ini
            $chkStmt = $pdo->prepare("SELECT id, status FROM transactions WHERE id = :id FOR UPDATE");
            $chkStmt->execute(['id' => $trxId]);
            $currentTrx = $chkStmt->fetch();

            if (!$currentTrx) {
                $pdo->rollBack();
                echo json_encode(["success" => false, "message" => "Transaksi tidak ditemukan."]);
                exit;
            }

            if (($currentTrx['status'] ?? '') === 'Batal') {
                $pdo->rollBack();
                echo json_encode(["success" => false, "message" => "Transaksi ini sudah dibatalkan sebelumnya."]);
                exit;
            }

            // Ambil seluruh item untuk dikembalikan ke stok
            $itemStmt = $pdo->prepare("SELECT product_id, quantity FROM transaction_details WHERE transaction_id = :tid");
            $itemStmt->execute(['tid' => $trxId]);
            $itemsToRestore = $itemStmt->fetchAll();

            $restoreStockStmt = $pdo->prepare("UPDATE products SET stock = stock + :qty WHERE id = :pid");
            foreach ($itemsToRestore as $item) {
                $restoreStockStmt->execute([
                    'qty' => intval($item['quantity']),
                    'pid' => intval($item['product_id'])
                ]);
            }

            // Update status transaksi menjadi Batal
            $updateStmt = $pdo->prepare("
                UPDATE transactions 
                SET status = 'Batal', void_reason = :reason, voided_at = NOW() 
                WHERE id = :id
            ");
            $updateStmt->execute([
                'reason' => $reason,
                'id'     => $trxId
            ]);

            $pdo->commit();

            echo json_encode([
                "success" => true,
                "message" => "Transaksi berhasil di-VOID/dibatalkan dan stok telah dikembalikan ke inventaris.",
                "transaction_id" => $trxId
            ]);
        } catch (Exception $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            echo json_encode(["success" => false, "message" => "Gagal memproses void: " . $e->getMessage()]);
        }
        exit;
    }

    // =========================================================================
    // AKSI SIMPAN TRANSAKSI BARU (CHECKOUT POS) - KHUSUS KASIR
    // =========================================================================
    if (isset($_SESSION['role']) && stripos($_SESSION['role'], 'admin') !== false) {
        echo json_encode([
            "success" => false,
            "message" => "Akses ditolak: Role Admin tidak memiliki izin melakukan transaksi POS kasir."
        ]);
        exit;
    }

    $invoice        = $input['invoice'] ?? ('INV-' . date('Y') . '-' . rand(1000, 9999));
    $user_id        = intval($input['user_id'] ?? 2); // Default Kasir
    $customer_name  = trim($input['customer_name'] ?? 'Pelanggan Umum');
    $order_type     = in_array($input['order_type'] ?? '', ['Dine-In', 'Takeaway']) ? $input['order_type'] : 'Dine-In';
    $table_number   = trim($input['table_number'] ?? '-');
    $subtotal       = floatval($input['subtotal'] ?? 0);
    $tax            = floatval($input['tax'] ?? 0);
    $discount       = floatval($input['discount'] ?? 0);
    $total_amount   = floatval($input['total_amount'] ?? 0);
    $cash_tendered  = floatval($input['cash_tendered'] ?? $total_amount);
    $change_due     = floatval($input['change_due'] ?? 0);
    $payment_method = in_array($input['payment_method'] ?? '', ['TUNAI', 'QRIS', 'DEBIT']) ? $input['payment_method'] : 'TUNAI';
    $items          = $input['items'] ?? [];

    if (empty($items)) {
        echo json_encode(["success" => false, "message" => "Keranjang transaksi kosong."]);
        exit;
    }

    try {
        $pdo->beginTransaction();

        // 1. Verifikasi ketersediaan stok produk sebelum memproses
        $chkStockStmt = $pdo->prepare("SELECT id, name, stock, cost_price FROM products WHERE id = :pid FOR UPDATE");
        $productSnapshots = [];

        foreach ($items as $item) {
            $pid = intval($item['product_id'] ?? $item['id']);
            $qty = intval($item['qty'] ?? 1);

            $chkStockStmt->execute(['pid' => $pid]);
            $prodRow = $chkStockStmt->fetch();

            if ($prodRow) {
                if ($prodRow['stock'] < $qty) {
                    $pdo->rollBack();
                    echo json_encode([
                        "success" => false, 
                        "message" => "Stok produk '{$prodRow['name']}' tidak mencukupi (sisa: {$prodRow['stock']}, dipesan: {$qty})."
                    ]);
                    exit;
                }
                $productSnapshots[$pid] = $prodRow;
            }
        }

        // 2. Insert Faktur Utama ke Tabel Transactions
        $sqlTrx = "INSERT INTO transactions 
                   (invoice, user_id, customer_name, order_type, table_number, subtotal, tax, discount, total_amount, cash_tendered, change_due, payment_method, status) 
                   VALUES 
                   (:inv, :uid, :cname, :otype, :tnum, :sub, :tax, :disc, :tot, :cash, :chg, :method, 'Selesai')";
        $stmtTrx = $pdo->prepare($sqlTrx);
        $stmtTrx->execute([
            'inv'    => $invoice,
            'uid'    => $user_id,
            'cname'  => $customer_name,
            'otype'  => $order_type,
            'tnum'   => $table_number,
            'sub'    => $subtotal,
            'tax'    => $tax,
            'disc'   => $discount,
            'tot'    => $total_amount,
            'cash'   => $cash_tendered,
            'chg'    => $change_due,
            'method' => $payment_method
        ]);
        $transactionId = $pdo->lastInsertId();

        // 3. Insert Rincian Item & Potong Stok Produk
        $sqlDet = "INSERT INTO transaction_details 
                   (transaction_id, product_id, quantity, cost_price, unit_price, subtotal) 
                   VALUES 
                   (:tid, :pid, :qty, :cost, :price, :sub)";
        $stmtDet = $pdo->prepare($sqlDet);

        $sqlStock = "UPDATE products SET stock = GREATEST(0, stock - :qty) WHERE id = :pid";
        $stmtStock = $pdo->prepare($sqlStock);

        foreach ($items as $item) {
            $pid   = intval($item['product_id'] ?? $item['id']);
            $qty   = intval($item['qty'] ?? 1);
            $price = floatval($item['price'] ?? 0);
            $cost  = floatval($item['cost_price'] ?? ($productSnapshots[$pid]['cost_price'] ?? ($price * 0.45)));
            $itemSub = $qty * $price;

            $stmtDet->execute([
                'tid'   => $transactionId,
                'pid'   => $pid,
                'qty'   => $qty,
                'cost'  => $cost,
                'price' => $price,
                'sub'   => $itemSub
            ]);

            // Potong stok produk
            $stmtStock->execute([
                'qty' => $qty,
                'pid' => $pid
            ]);
        }

        $pdo->commit();

        echo json_encode([
            "success" => true,
            "message" => "Transaksi berhasil dicatat dan stok dipotong di MySQL.",
            "invoice" => $invoice,
            "id"      => $transactionId
        ]);
    } catch (Exception $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        echo json_encode(["success" => false, "message" => "Gagal memproses transaksi: " . $e->getMessage()]);
    }
    exit;
}

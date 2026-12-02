<?php
/**
 * API Manajemen Shift Kasir & Rekonsiliasi Kas Fisik (MySQL Backend)
 * Mendukung:
 * - GET: Ambil status shift aktif
 * - POST (action=open): Buka shift baru dengan modal awal
 * - POST (action=close): Tutup shift, hitung selisih kas fisik vs sistem (Z-Report)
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

// 1. GET: Ambil Shift Aktif (OPEN)
if ($method === 'GET') {
    try {
        $stmt = $pdo->query("
            SELECT s.*, u.full_name AS cashier_name, u.role AS cashier_role
            FROM shifts s
            LEFT JOIN users u ON s.user_id = u.id
            WHERE s.status = 'OPEN'
            ORDER BY s.id DESC
            LIMIT 1
        ");
        $activeShift = $stmt->fetch();

        if ($activeShift) {
            // Hitung akumulasi penjualan tunai & non-tunai sejak shift dibuka
            $openedAt = $activeShift['opened_at'];
            $salesStmt = $pdo->prepare("
                SELECT 
                    COALESCE(SUM(CASE WHEN payment_method = 'TUNAI' AND status != 'Batal' THEN total_amount ELSE 0 END), 0) AS current_cash_sales,
                    COALESCE(SUM(CASE WHEN payment_method != 'TUNAI' AND status != 'Batal' THEN total_amount ELSE 0 END), 0) AS current_non_cash_sales,
                    COUNT(CASE WHEN status != 'Batal' THEN 1 END) AS transaction_count
                FROM transactions
                WHERE created_at >= :opened_at
            ");
            $salesStmt->execute(['opened_at' => $openedAt]);
            $salesData = $salesStmt->fetch();

            $activeShift['total_cash_sales'] = floatval($salesData['current_cash_sales']);
            $activeShift['total_non_cash_sales'] = floatval($salesData['current_non_cash_sales']);
            $activeShift['transaction_count'] = intval($salesData['transaction_count']);
            $activeShift['expected_drawer_cash'] = floatval($activeShift['start_cash']) + floatval($salesData['current_cash_sales']);

            echo json_encode(["success" => true, "has_active_shift" => true, "data" => $activeShift]);
        } else {
            echo json_encode(["success" => true, "has_active_shift" => false, "data" => null]);
        }
    } catch (Exception $e) {
        echo json_encode(["success" => false, "message" => $e->getMessage()]);
    }
    exit;
}

// 2. POST: Buka Shift Baru atau Tutup Shift
if ($method === 'POST') {
    if (isset($_SESSION['role']) && stripos($_SESSION['role'], 'admin') !== false) {
        echo json_encode([
            "success" => false,
            "message" => "Akses ditolak: Manajemen shift kasir hanya untuk operator Kasir."
        ]);
        exit;
    }

    $input = json_decode(file_get_contents("php://input"), true);
    if (!is_array($input)) {
        $input = $_POST;
    }

    $action = $input['action'] ?? 'open';

    // A. BUKA SHIFT
    if ($action === 'open') {
        $userId    = intval($input['user_id'] ?? ($_SESSION['user_id'] ?? 2));
        $startCash = floatval($input['start_cash'] ?? 0);
        $notes     = trim($input['notes'] ?? 'Shift Kasir Baru');

        try {
            // Tutup shift lama yang masih menggantung jika ada
            $pdo->prepare("UPDATE shifts SET status = 'CLOSED', closed_at = NOW() WHERE status = 'OPEN'")->execute();

            $stmt = $pdo->prepare("
                INSERT INTO shifts (user_id, start_cash, total_cash_sales, total_non_cash_sales, status, notes, opened_at)
                VALUES (:uid, :cash, 0, 0, 'OPEN', :notes, NOW())
            ");
            $stmt->execute([
                'uid'   => $userId,
                'cash'  => $startCash,
                'notes' => $notes
            ]);

            $newShiftId = $pdo->lastInsertId();
            echo json_encode([
                "success" => true,
                "message" => "Shift kasir berhasil dibuka dengan modal awal " . number_format($startCash, 0, ',', '.'),
                "shift_id" => $newShiftId
            ]);
        } catch (Exception $e) {
            echo json_encode(["success" => false, "message" => "Gagal membuka shift: " . $e->getMessage()]);
        }
        exit;
    }

    // B. TUTUP SHIFT & REKONSILIASI KAS (Z-REPORT)
    if ($action === 'close') {
        $shiftId    = intval($input['shift_id'] ?? 0);
        $actualCash = floatval($input['actual_cash'] ?? 0);
        $closeNotes = trim($input['notes'] ?? '');

        try {
            // Ambil data shift
            if ($shiftId > 0) {
                $stmt = $pdo->prepare("SELECT * FROM shifts WHERE id = :id");
                $stmt->execute(['id' => $shiftId]);
            } else {
                $stmt = $pdo->query("SELECT * FROM shifts WHERE status = 'OPEN' ORDER BY id DESC LIMIT 1");
            }
            $shift = $stmt->fetch();

            if (!$shift) {
                echo json_encode(["success" => false, "message" => "Tidak ada shift aktif yang ditemukan."]);
                exit;
            }

            // Hitung total penjualan tunai & non-tunai yang sah
            $salesStmt = $pdo->prepare("
                SELECT 
                    COALESCE(SUM(CASE WHEN payment_method = 'TUNAI' AND status != 'Batal' THEN total_amount ELSE 0 END), 0) AS total_cash,
                    COALESCE(SUM(CASE WHEN payment_method != 'TUNAI' AND status != 'Batal' THEN total_amount ELSE 0 END), 0) AS total_non_cash,
                    COUNT(CASE WHEN status != 'Batal' THEN 1 END) AS count_trx
                FROM transactions
                WHERE created_at >= :opened_at
            ");
            $salesStmt->execute(['opened_at' => $shift['opened_at']]);
            $sales = $salesStmt->fetch();

            $startCash     = floatval($shift['start_cash']);
            $cashSales     = floatval($sales['total_cash']);
            $nonCashSales  = floatval($sales['total_non_cash']);
            $expectedCash  = $startCash + $cashSales;
            $difference    = $actualCash - $expectedCash;

            // Update shift
            $updStmt = $pdo->prepare("
                UPDATE shifts 
                SET total_cash_sales = :tcash,
                    total_non_cash_sales = :tnoncash,
                    actual_cash = :actual,
                    cash_difference = :diff,
                    status = 'CLOSED',
                    closed_at = NOW(),
                    notes = CONCAT(COALESCE(notes, ''), ' | Tutup: ', :notes)
                WHERE id = :id
            ");
            $updStmt->execute([
                'tcash'    => $cashSales,
                'tnoncash' => $nonCashSales,
                'actual'   => $actualCash,
                'diff'     => $difference,
                'notes'    => $closeNotes,
                'id'       => $shift['id']
            ]);

            echo json_encode([
                "success" => true,
                "message" => "Shift berhasil ditutup dan rekapitulasi kas tercatat.",
                "recap"   => [
                    "shift_id"         => $shift['id'],
                    "start_cash"       => $startCash,
                    "cash_sales"       => $cashSales,
                    "non_cash_sales"   => $nonCashSales,
                    "expected_cash"    => $expectedCash,
                    "actual_cash"      => $actualCash,
                    "difference"       => $difference,
                    "transaction_count"=> intval($sales['count_trx'])
                ]
            ]);
        } catch (Exception $e) {
            echo json_encode(["success" => false, "message" => "Gagal menutup shift: " . $e->getMessage()]);
        }
        exit;
    }
}


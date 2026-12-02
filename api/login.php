<?php
/**
 * API Otentikasi Login & Sesi (MySQL Backend)
 * Menerima POST JSON: { username, password } atau { action: 'logout' }
 */

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// Tangani Logout via GET / POST
if (isset($_GET['action']) && $_GET['action'] === 'logout') {
    $_SESSION = [];
    if (ini_get("session.use_cookies")) {
        $params = session_get_cookie_params();
        setcookie(session_name(), '', time() - 42000,
            $params["path"], $params["domain"],
            $params["secure"], $params["httponly"]
        );
    }
    session_destroy();
    echo json_encode(["success" => true, "message" => "Sesi berhasil ditutup."]);
    exit;
}

// Jika dibuka langsung di browser (metode GET), otomatis arahkan ke index.html
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    header("Location: ../index.html");
    exit;
}

require_once __DIR__ . "/../config/database.php";

if (!$pdo) {
    echo json_encode([
        "success" => false,
        "mode"    => "local_fallback",
        "message" => "MySQL belum aktif atau database 'db_kasir' / 'pos_toko' belum di-import."
    ]);
    exit;
}

$input = json_decode(file_get_contents("php://input"), true);
if (!is_array($input)) {
    $input = $_POST;
}

// Cek jika request logout
if (($input['action'] ?? '') === 'logout') {
    $_SESSION = [];
    session_destroy();
    echo json_encode(["success" => true, "message" => "Logout berhasil."]);
    exit;
}

$user_input = trim($input['username'] ?? '');
$pass_input = trim($input['password'] ?? '');

if (empty($user_input) || empty($pass_input)) {
    echo json_encode([
        "success" => false,
        "message" => "Username dan password wajib diisi."
    ]);
    exit;
}

try {
    $stmt = $pdo->prepare("SELECT id, full_name, username, password, role, shift FROM users WHERE username = :u LIMIT 1");
    $stmt->execute(['u' => $user_input]);
    $user = $stmt->fetch();

    if ($user && password_verify($pass_input, $user['password'])) {
        // Rehash otomatis jika algoritma/cost diperbarui di masa mendatang
        if (password_needs_rehash($user['password'], PASSWORD_BCRYPT)) {
            $newHash = password_hash($pass_input, PASSWORD_BCRYPT);
            $pdo->prepare("UPDATE users SET password = :p WHERE id = :id")
                ->execute(['p' => $newHash, 'id' => $user['id']]);
        }

        // Simpan ke PHP Session
        $_SESSION['user_id']   = $user['id'];
        $_SESSION['user_name'] = $user['full_name'];
        $_SESSION['username']  = $user['username'];
        $_SESSION['role']      = $user['role'];
        $_SESSION['shift']     = $user['shift'];

        unset($user['password']);
        echo json_encode([
            "success" => true,
            "mode"    => "mysql",
            "message" => "Login berhasil melalui MySQL!",
            "user"    => [
                "id"       => $user['id'],
                "name"     => $user['full_name'],
                "username" => $user['username'],
                "role"     => $user['role'],
                "shift"    => $user['shift']
            ]
        ]);
    } else {
        echo json_encode([
            "success" => false,
            "mode"    => "mysql",
            "message" => "Username atau kata sandi tidak cocok."
        ]);
    }
} catch (Exception $e) {
    echo json_encode([
        "success" => false,
        "message" => "Terjadi kesalahan server: " . $e->getMessage()
    ]);
}

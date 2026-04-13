<?php
/**
 * ChessPractice API - Initialization
 * Handles CORS, database connection, and common utilities
 */

// CORS headers
$origin = isset($_SERVER['HTTP_ORIGIN']) ? $_SERVER['HTTP_ORIGIN'] : '';
$allowedOrigins = [
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://localhost',
    'http://127.0.0.1',
    'https://chesspractice.thegeniuschessquiz.org',
    'http://chesspractice.thegeniuschessquiz.org'
];

if (in_array($origin, $allowedOrigins, true) || $origin === '') {
    header_remove('Access-Control-Allow-Origin');
    if ($origin !== '') {
        header("Access-Control-Allow-Origin: {$origin}");
    } else {
        header("Access-Control-Allow-Origin: *");
    }
}

header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Auth-Token');
header('Access-Control-Allow-Credentials: true');
header('Content-Type: application/json');

// Handle preflight
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// Database configuration
define('DB_HOST', 'localhost');
define('DB_NAME', 'thegwuwg_chesspractice');
define('DB_USER', 'thegwuwg_mrtenderchess');
define('DB_PASS', 'jango2jango2');

/**
 * Get PDO database connection
 */
function get_pdo(): PDO
{
    static $pdo = null;
    if ($pdo === null) {
        $dsn = 'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4';
        $options = [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ];
        $pdo = new PDO($dsn, DB_USER, DB_PASS, $options);
    }
    return $pdo;
}

/**
 * Send JSON response
 */
function send_json(int $status, array $data): void
{
    http_response_code($status);
    echo json_encode($data);
    exit;
}

/**
 * Read JSON body from request
 */
function read_json_body(): array
{
    $raw = file_get_contents('php://input');
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

/**
 * Get bearer token from Authorization header
 */
function get_bearer_token(): ?string
{
    $headers = getallheaders();
    $auth = $headers['Authorization'] ?? $headers['authorization'] ?? '';
    if (preg_match('/Bearer\s+(.+)/i', $auth, $matches)) {
        return $matches[1];
    }
    return $headers['X-Auth-Token'] ?? $headers['x-auth-token'] ?? null;
}

/**
 * Verify JWT token and return user data
 */
function verify_token(PDO $pdo, string $token): ?array
{
    $stmt = $pdo->prepare('SELECT u.id, u.name, u.username, u.email, u.role FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = :token AND s.expires_at > NOW()');
    $stmt->execute([':token' => $token]);
    return $stmt->fetch() ?: null;
}

/**
 * Create session token for user
 */
function create_session(PDO $pdo, int $userId): string
{
    $token = bin2hex(random_bytes(32));
    $expiresAt = date('Y-m-d H:i:s', strtotime('+7 days'));

    // Remove old sessions for this user
    $pdo->prepare('DELETE FROM sessions WHERE user_id = :uid')->execute([':uid' => $userId]);

    // Create new session
    $stmt = $pdo->prepare('INSERT INTO sessions (user_id, token, expires_at) VALUES (:uid, :token, :expires)');
    $stmt->execute([':uid' => $userId, ':token' => $token, ':expires' => $expiresAt]);

    return $token;
}

/**
 * Require authentication - returns user data or exits with 401
 */
function require_auth(PDO $pdo): array
{
    $token = get_bearer_token();
    if (!$token) {
        send_json(401, ['success' => false, 'error' => 'No token provided']);
    }
    $user = verify_token($pdo, $token);
    if (!$user) {
        send_json(401, ['success' => false, 'error' => 'Invalid or expired token']);
    }
    return $user;
}

/**
 * Require admin role
 */
function require_admin(PDO $pdo): array
{
    $user = require_auth($pdo);
    if ($user['role'] !== 'admin') {
        send_json(403, ['success' => false, 'error' => 'Admin access required']);
    }
    return $user;
}

<?php
/**
 * Auth API - Login
 * POST /api/auth/login.php
 */
require_once __DIR__ . '/../init.php';

$body = read_json_body();
$username = trim($body['username'] ?? '');
$password = $body['password'] ?? '';

if ($username === '' || $password === '') {
    send_json(400, ['success' => false, 'error' => 'Username and password are required']);
}

try {
    $pdo = get_pdo();

    // Find user by username or email
    $stmt = $pdo->prepare('SELECT id, name, email, username, password, role FROM users WHERE username = :u OR email = :e LIMIT 1');
    $stmt->execute([':u' => $username, ':e' => $username]);
    $user = $stmt->fetch();

    if (!$user || !password_verify($password, $user['password'])) {
        send_json(401, ['success' => false, 'error' => 'Invalid credentials']);
    }

    // Create session
    $token = create_session($pdo, (int) $user['id']);

    send_json(200, [
        'success' => true,
        'token' => $token,
        'user' => [
            'id' => (int) $user['id'],
            'name' => $user['name'],
            'username' => $user['username'],
            'email' => $user['email'],
            'role' => $user['role']
        ]
    ]);

} catch (Throwable $e) {
    error_log("Login error: " . $e->getMessage());
    send_json(500, ['success' => false, 'error' => 'Login failed']);
}

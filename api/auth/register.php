<?php
/**
 * Auth API - Register
 * POST /api/auth/register.php
 */
require_once __DIR__ . '/../init.php';

$body = read_json_body();
$name = trim($body['name'] ?? '');
$username = trim($body['username'] ?? '');
$email = trim($body['email'] ?? '');
$password = $body['password'] ?? '';

if ($name === '' || $username === '' || $password === '') {
    send_json(400, ['success' => false, 'error' => 'Name, username, and password are required']);
}

if (strlen($password) < 6) {
    send_json(400, ['success' => false, 'error' => 'Password must be at least 6 characters']);
}

try {
    $pdo = get_pdo();

    // Check if username or email exists
    $stmt = $pdo->prepare('SELECT id FROM users WHERE username = :u OR (email = :e AND email != "") LIMIT 1');
    $stmt->execute([':u' => $username, ':e' => $email]);
    if ($stmt->fetch()) {
        send_json(409, ['success' => false, 'error' => 'Username or email already exists']);
    }

    // Create user
    $hashedPassword = password_hash($password, PASSWORD_DEFAULT);
    $stmt = $pdo->prepare('INSERT INTO users (name, username, email, password, role) VALUES (:name, :username, :email, :password, "student")');
    $stmt->execute([
        ':name' => $name,
        ':username' => $username,
        ':email' => $email ?: null,
        ':password' => $hashedPassword
    ]);

    $userId = (int) $pdo->lastInsertId();

    // Create session
    $token = create_session($pdo, $userId);

    send_json(201, [
        'success' => true,
        'token' => $token,
        'user' => [
            'id' => $userId,
            'name' => $name,
            'username' => $username,
            'email' => $email,
            'role' => 'student'
        ]
    ]);

} catch (Throwable $e) {
    error_log("Register error: " . $e->getMessage());
    send_json(500, ['success' => false, 'error' => 'Registration failed']);
}

<?php
/**
 * Auth API - Check Session
 * GET /api/auth/me.php
 */
require_once __DIR__ . '/../init.php';

try {
    $pdo = get_pdo();
    $user = require_auth($pdo);

    send_json(200, [
        'success' => true,
        'loggedIn' => true,
        'user' => [
            'id' => (int) $user['id'],
            'name' => $user['name'],
            'email' => $user['email'],
            'role' => $user['role']
        ]
    ]);

} catch (Throwable $e) {
    send_json(200, [
        'success' => true,
        'loggedIn' => false,
        'user' => null
    ]);
}

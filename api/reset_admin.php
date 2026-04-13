<?php
// C:\xampp\htdocs\chesspractice\api\reset_admin.php
require_once __DIR__ . '/init.php';

try {
    $pdo = get_pdo();

    $username = 'admin';
    $password = 'admin123';

    // Check current state
    $stmt = $pdo->prepare("SELECT id, password FROM users WHERE username = ?");
    $stmt->execute([$username]);
    $user = $stmt->fetch();

    if (!$user) {
        die("User 'admin' not found!\n");
    }

    echo "Current Hash: " . $user['password'] . "\n";
    if (password_verify($password, $user['password'])) {
        echo "MATCH: 'admin123' matches current hash.\n";
    } else {
        echo "MISMATCH: 'admin123' does NOT match current hash.\n";

        // Reset
        $newHash = password_hash($password, PASSWORD_DEFAULT);
        $update = $pdo->prepare("UPDATE users SET password = ? WHERE id = ?");
        $update->execute([$newHash, $user['id']]);
        echo "UPDATED: Password reset to 'admin123'.\n";
        echo "New Hash: $newHash\n";
    }

} catch (Throwable $e) {
    echo "Error: " . $e->getMessage() . "\n";
}

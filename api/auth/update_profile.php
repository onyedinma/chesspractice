<?php
/**
 * Auth API - Update Own Profile
 * POST /api/auth/update_profile.php
 * 
 * Allows any logged-in user to update their own username and/or password
 */
require_once __DIR__ . '/../init.php';

try {
    $pdo = get_pdo();
    $user = require_auth($pdo);

    $data = read_json_body();
    $newUsername = trim($data['username'] ?? '');
    $newPassword = $data['password'] ?? '';
    $currentPassword = $data['current_password'] ?? '';

    // Build update query dynamically based on what's provided
    $updates = [];
    $params = [];

    // Handle username update
    if ($newUsername !== '' && $newUsername !== $user['username']) {
        // Check if username is already taken by another user
        $stmt = $pdo->prepare("SELECT id FROM users WHERE username = ? AND id != ?");
        $stmt->execute([$newUsername, $user['id']]);
        if ($stmt->fetch()) {
            send_json(400, ['success' => false, 'error' => 'Username is already taken']);
        }
        $updates[] = "username = ?";
        $params[] = $newUsername;
    }

    // Handle password update - requires current password verification
    if ($newPassword !== '') {
        if (strlen($newPassword) < 4) {
            send_json(400, ['success' => false, 'error' => 'Password must be at least 4 characters']);
        }

        // Verify current password
        if (!$currentPassword) {
            send_json(400, ['success' => false, 'error' => 'Current password is required to change password']);
        }

        $stmt = $pdo->prepare("SELECT password FROM users WHERE id = ?");
        $stmt->execute([$user['id']]);
        $userData = $stmt->fetch();

        if (!password_verify($currentPassword, $userData['password'])) {
            send_json(400, ['success' => false, 'error' => 'Current password is incorrect']);
        }

        $updates[] = "password = ?";
        $params[] = password_hash($newPassword, PASSWORD_DEFAULT);
    }

    // If nothing to update
    if (empty($updates)) {
        send_json(400, ['success' => false, 'error' => 'No changes provided']);
    }

    // Execute update
    $params[] = $user['id'];
    $sql = "UPDATE users SET " . implode(", ", $updates) . " WHERE id = ?";
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);

    // Return updated user info
    $stmt = $pdo->prepare("SELECT id, name, username, email, role FROM users WHERE id = ?");
    $stmt->execute([$user['id']]);
    $updatedUser = $stmt->fetch();

    send_json(200, [
        'success' => true,
        'message' => 'Profile updated successfully',
        'user' => [
            'id' => (int) $updatedUser['id'],
            'name' => $updatedUser['name'],
            'username' => $updatedUser['username'],
            'email' => $updatedUser['email'],
            'role' => $updatedUser['role']
        ]
    ]);

} catch (Throwable $e) {
    error_log("Update profile error: " . $e->getMessage());
    send_json(500, ['success' => false, 'error' => 'Failed to update profile']);
}

<?php
/**
 * Admin API - Update Student Credentials
 * POST /api/admin/update_student.php
 * 
 * Allows admin to update a student's username and/or password
 */
require_once __DIR__ . '/../init.php';

try {
    $pdo = get_pdo();
    require_admin($pdo);

    $data = read_json_body();
    $studentId = $data['student_id'] ?? null;
    $newUsername = trim($data['username'] ?? '');
    $newPassword = $data['password'] ?? '';

    if (!$studentId) {
        send_json(400, ['success' => false, 'error' => 'Student ID is required']);
    }

    // Verify the student exists and is actually a student
    $stmt = $pdo->prepare("SELECT id, username FROM users WHERE id = ? AND role = 'student'");
    $stmt->execute([$studentId]);
    $student = $stmt->fetch();

    if (!$student) {
        send_json(404, ['success' => false, 'error' => 'Student not found']);
    }

    // Build update query dynamically based on what's provided
    $updates = [];
    $params = [];

    // Handle username update
    if ($newUsername !== '' && $newUsername !== $student['username']) {
        // Check if username is already taken by another user
        $stmt = $pdo->prepare("SELECT id FROM users WHERE username = ? AND id != ?");
        $stmt->execute([$newUsername, $studentId]);
        if ($stmt->fetch()) {
            send_json(400, ['success' => false, 'error' => 'Username is already taken']);
        }
        $updates[] = "username = ?";
        $params[] = $newUsername;
    }

    // Handle password update
    if ($newPassword !== '') {
        if (strlen($newPassword) < 4) {
            send_json(400, ['success' => false, 'error' => 'Password must be at least 4 characters']);
        }
        $updates[] = "password = ?";
        $params[] = password_hash($newPassword, PASSWORD_DEFAULT);
    }

    // If nothing to update
    if (empty($updates)) {
        send_json(400, ['success' => false, 'error' => 'No changes provided']);
    }

    // Execute update
    $params[] = $studentId;
    $sql = "UPDATE users SET " . implode(", ", $updates) . " WHERE id = ?";
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);

    send_json(200, [
        'success' => true,
        'message' => 'Student updated successfully'
    ]);

} catch (Throwable $e) {
    error_log("Update student error: " . $e->getMessage());
    send_json(500, ['success' => false, 'error' => 'Failed to update student']);
}

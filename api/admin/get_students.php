<?php
/**
 * Admin API - Get All Students with Progress Summary
 * GET /api/admin/get_students.php
 */
require_once __DIR__ . '/../init.php';

try {
    $pdo = get_pdo();
    require_admin($pdo);

    // Get all students with their progress summary
    $stmt = $pdo->query("
        SELECT 
            u.id,
            u.name,
            u.username,
            u.email,
            u.created_at,
            COALESCE(SUM(sp.total_attempted), 0) as total_attempted,
            COALESCE(SUM(sp.total_correct), 0) as total_correct,
            COUNT(DISTINCT sp.bank_id) as banks_started
        FROM users u
        LEFT JOIN student_progress sp ON sp.user_id = u.id
        WHERE u.role = 'student'
        GROUP BY u.id
        ORDER BY u.name ASC
    ");

    $students = [];
    while ($row = $stmt->fetch()) {
        $accuracy = $row['total_attempted'] > 0
            ? round(($row['total_correct'] / $row['total_attempted']) * 100)
            : 0;

        $students[] = [
            'id' => (int) $row['id'],
            'name' => $row['name'],
            'username' => $row['username'],
            'email' => $row['email'],
            'createdAt' => $row['created_at'],
            'totalAttempted' => (int) $row['total_attempted'],
            'totalCorrect' => (int) $row['total_correct'],
            'accuracy' => $accuracy,
            'banksStarted' => (int) $row['banks_started']
        ];
    }

    send_json(200, [
        'success' => true,
        'students' => $students,
        'count' => count($students)
    ]);

} catch (Throwable $e) {
    error_log("Get students error: " . $e->getMessage());
    send_json(500, ['success' => false, 'error' => 'Failed to fetch students']);
}

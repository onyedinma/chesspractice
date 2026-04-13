<?php
require_once __DIR__ . '/../init.php';

try {
    $pdo = get_pdo();

    // Total users
    $stmt = $pdo->query("SELECT COUNT(*) FROM users WHERE role = 'student'");
    $totalStudents = $stmt->fetchColumn();

    // Total puzzles
    $stmt = $pdo->query("SELECT COUNT(*) FROM puzzles");
    $totalPuzzles = $stmt->fetchColumn();

    // Total attempts
    $stmt = $pdo->query("SELECT COUNT(*) FROM puzzle_attempts");
    $totalAttempts = $stmt->fetchColumn();

    echo json_encode([
        'success' => true,
        'stats' => [
            'students' => $totalStudents,
            'puzzles' => $totalPuzzles,
            'attempts' => $totalAttempts
        ]
    ]);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
}

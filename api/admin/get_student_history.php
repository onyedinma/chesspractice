<?php
/**
 * Admin API - Get Student's Puzzle History
 * GET /api/admin/get_student_history.php?student_id=X
 */
require_once __DIR__ . '/../init.php';

try {
    $pdo = get_pdo();
    require_admin($pdo);

    $studentId = (int) ($_GET['student_id'] ?? 0);
    if ($studentId <= 0) {
        send_json(400, ['success' => false, 'error' => 'student_id is required']);
    }

    // Get student info
    $studentStmt = $pdo->prepare('SELECT id, name, username, email FROM users WHERE id = :id AND role = :role');
    $studentStmt->execute([':id' => $studentId, ':role' => 'student']);
    $student = $studentStmt->fetch();

    if (!$student) {
        send_json(404, ['success' => false, 'error' => 'Student not found']);
    }

    // Get student's progress by bank
    $progressStmt = $pdo->prepare("
        SELECT 
            sp.bank_id,
            pb.name as bank_name,
            sp.total_attempted,
            sp.total_correct,
            sp.current_puzzle_index,
            (SELECT COUNT(*) FROM puzzles WHERE bank_id = sp.bank_id) as total_puzzles
        FROM student_progress sp
        JOIN puzzle_banks pb ON pb.id = sp.bank_id
        WHERE sp.user_id = :uid
        ORDER BY pb.name ASC
    ");
    $progressStmt->execute([':uid' => $studentId]);
    $progress = [];
    while ($row = $progressStmt->fetch()) {
        $progress[] = [
            'bankId' => (int) $row['bank_id'],
            'bankName' => $row['bank_name'],
            'totalAttempted' => (int) $row['total_attempted'],
            'totalCorrect' => (int) $row['total_correct'],
            'currentIndex' => (int) $row['current_puzzle_index'],
            'totalPuzzles' => (int) $row['total_puzzles'],
            'accuracy' => $row['total_attempted'] > 0
                ? round(($row['total_correct'] / $row['total_attempted']) * 100)
                : 0
        ];
    }

    // Get recent attempts
    $attemptsStmt = $pdo->prepare("
        SELECT 
            pa.id as attempt_id,
            pa.student_move,
            pa.is_correct,
            pa.attempted_at,
            pa.time_taken_seconds,
            pa.session_time_seconds,
            p.id as puzzle_id,
            p.fen,
            p.correct_move,
            p.instruction,
            pb.name as bank_name
        FROM puzzle_attempts pa
        JOIN puzzles p ON p.id = pa.puzzle_id
        JOIN puzzle_banks pb ON pb.id = p.bank_id
        WHERE pa.user_id = :uid
        ORDER BY pa.attempted_at DESC
        LIMIT 50
    ");
    $attemptsStmt->execute([':uid' => $studentId]);
    $attempts = [];
    while ($row = $attemptsStmt->fetch()) {
        $attempts[] = [
            'attemptId' => (int) $row['attempt_id'],
            'puzzleId' => (int) $row['puzzle_id'],
            'fen' => $row['fen'],
            'correctMove' => $row['correct_move'],
            'studentMove' => $row['student_move'],
            'instruction' => $row['instruction'],
            'isCorrect' => (bool) $row['is_correct'],
            'bankName' => $row['bank_name'],
            'attemptedAt' => $row['attempted_at'],
            'timeTaken' => $row['time_taken_seconds'] !== null ? (int) $row['time_taken_seconds'] : null,
            'sessionTime' => $row['session_time_seconds'] !== null ? (int) $row['session_time_seconds'] : null
        ];
    }

    send_json(200, [
        'success' => true,
        'student' => [
            'id' => (int) $student['id'],
            'name' => $student['name'],
            'username' => $student['username'],
            'email' => $student['email']
        ],
        'progress' => $progress,
        'attempts' => $attempts
    ]);

} catch (Throwable $e) {
    error_log("Get student history error: " . $e->getMessage());
    send_json(500, ['success' => false, 'error' => 'Failed to fetch student history']);
}

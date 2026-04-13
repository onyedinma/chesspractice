<?php
/**
 * Puzzles API - Get Student's Puzzle History
 * GET /api/puzzles/history.php?bank_id=X (optional)
 */
require_once __DIR__ . '/../init.php';

try {
    $pdo = get_pdo();
    $user = require_auth($pdo);

    $bankId = isset($_GET['bank_id']) ? (int) $_GET['bank_id'] : null;

    // Build query to get attempt history with puzzle details
    $sql = "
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
            p.hint,
            p.instruction,
            p.explanation,
            pb.id as bank_id,
            pb.name as bank_name
        FROM puzzle_attempts pa
        JOIN puzzles p ON p.id = pa.puzzle_id
        JOIN puzzle_banks pb ON pb.id = p.bank_id
        WHERE pa.user_id = :uid
    ";

    $params = [':uid' => $user['id']];

    if ($bankId) {
        $sql .= " AND p.bank_id = :bid";
        $params[':bid'] = $bankId;
    }

    $sql .= " ORDER BY pa.attempted_at DESC LIMIT 100";

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $attempts = $stmt->fetchAll();

    // Format the response
    $history = array_map(function ($row) {
        return [
            'attemptId' => (int) $row['attempt_id'],
            'puzzleId' => (int) $row['puzzle_id'],
            'fen' => $row['fen'],
            'correctMove' => $row['correct_move'],
            'studentMove' => $row['student_move'],
            'isCorrect' => (bool) $row['is_correct'],
            'hint' => $row['hint'],
            'instruction' => $row['instruction'],
            'explanation' => $row['explanation'],
            'bankId' => (int) $row['bank_id'],
            'bankName' => $row['bank_name'],
            'attemptedAt' => $row['attempted_at'],
            'timeTaken' => $row['time_taken_seconds'] !== null ? (int) $row['time_taken_seconds'] : null,
            'sessionTime' => $row['session_time_seconds'] !== null ? (int) $row['session_time_seconds'] : null
        ];
    }, $attempts);

    send_json(200, [
        'success' => true,
        'history' => $history,
        'count' => count($history)
    ]);

} catch (Throwable $e) {
    error_log("History error: " . $e->getMessage());
    send_json(500, ['success' => false, 'error' => 'Failed to fetch history']);
}

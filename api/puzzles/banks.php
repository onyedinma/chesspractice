<?php
/**
 * Puzzles API - Get Banks List
 * GET /api/puzzles/banks.php
 */
require_once __DIR__ . '/../init.php';

try {
    $pdo = get_pdo();
    $user = require_auth($pdo);

    // Get all active puzzle banks with puzzle counts and user progress
    $stmt = $pdo->prepare("
        SELECT 
            pb.id,
            pb.name,
            pb.description,
            pb.difficulty,
            pb.time_limit_seconds,
            pb.created_at,
            COUNT(DISTINCT p.id) as total_puzzles,
            COALESCE(sp.total_attempted, 0) as attempted,
            COALESCE(sp.total_correct, 0) as correct,
            COALESCE(sp.current_puzzle_index, 0) as current_index,
            sp.started_at
        FROM puzzle_banks pb
        LEFT JOIN puzzles p ON p.bank_id = pb.id
        LEFT JOIN student_progress sp ON sp.bank_id = pb.id AND sp.user_id = :uid
        WHERE pb.is_active = 1
        GROUP BY pb.id
        ORDER BY pb.difficulty, pb.name
    ");
    $stmt->execute([':uid' => $user['id']]);
    $banks = $stmt->fetchAll();

    // Calculate accuracy for each bank
    $result = array_map(function ($bank) {
        $accuracy = $bank['attempted'] > 0
            ? round(($bank['correct'] / $bank['attempted']) * 100)
            : 0;

        // Check if timer has expired for timed banks
        $timeExpired = false;
        $timeLimitSecs = (int) ($bank['time_limit_seconds'] ?? 0);
        if ($timeLimitSecs > 0 && !empty($bank['started_at'])) {
            $startedAt = strtotime($bank['started_at']);
            $elapsed = time() - $startedAt;
            if ($elapsed >= $timeLimitSecs) {
                $timeExpired = true;
            }
        }

        return [
            'id' => (int) $bank['id'],
            'name' => $bank['name'],
            'description' => $bank['description'],
            'difficulty' => $bank['difficulty'],
            'time_limit_seconds' => $timeLimitSecs,
            'totalPuzzles' => (int) $bank['total_puzzles'],
            'attempted' => (int) $bank['attempted'],
            'correct' => (int) $bank['correct'],
            'accuracy' => $accuracy,
            'currentIndex' => (int) $bank['current_index'],
            'timerStarted' => !empty($bank['started_at']),
            'timeExpired' => $timeExpired,
            'createdAt' => $bank['created_at']
        ];
    }, $banks);

    send_json(200, ['success' => true, 'banks' => $result]);

} catch (Throwable $e) {
    error_log("Banks list error: " . $e->getMessage());
    send_json(500, ['success' => false, 'error' => 'Failed to fetch puzzle banks']);
}

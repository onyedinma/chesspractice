<?php
/**
 * Puzzles API - Get Next Puzzle
 * GET /api/puzzles/next.php?bank_id=X
 */
require_once __DIR__ . '/../init.php';

try {
    $pdo = get_pdo();
    $user = require_auth($pdo);

    $bankId = (int) ($_GET['bank_id'] ?? 0);
    if ($bankId <= 0) {
        send_json(400, ['success' => false, 'error' => 'bank_id is required']);
    }

    // Get time limit for the bank
    $bankStmt = $pdo->prepare('SELECT name, time_limit_seconds FROM puzzle_banks WHERE id = :id');
    $bankStmt->execute([':id' => $bankId]);
    $bank = $bankStmt->fetch();

    if (!$bank) {
        send_json(404, ['success' => false, 'error' => 'Bank not found']);
    }

    $timeLimit = (int) $bank['time_limit_seconds'];
    $bankName = $bank['name'];

    // Get user's current progress in this bank
    $progressStmt = $pdo->prepare('SELECT current_puzzle_index, started_at FROM student_progress WHERE user_id = :uid AND bank_id = :bid');
    $progressStmt->execute([':uid' => $user['id'], ':bid' => $bankId]);
    $progress = $progressStmt->fetch();

    $currentIndex = $progress ? (int) $progress['current_puzzle_index'] : 0;

    // Time limit logic
    $timeRemaining = null;
    $timeExpired = false;

    if ($timeLimit > 0) {
        if (!$progress || !$progress['started_at']) {
            // First time starting this timed bank (or first time after reset)
            // If progress record doesn't exist, it will be created implicitly by next update or we should create it now?
            // Usually student_progress is created/updated on first answer? 
            // Better to ensure it exists or update it now to set started_at.

            // If we are here, either no record, or record exists but started_at is NULL
            // We should start the timer NOW.
            $now = date('Y-m-d H:i:s');
            if ($progress) {
                $pdo->prepare('UPDATE student_progress SET started_at = :now WHERE user_id = :uid AND bank_id = :bid')
                    ->execute([':now' => $now, ':uid' => $user['id'], ':bid' => $bankId]);
            } else {
                $pdo->prepare('INSERT INTO student_progress (user_id, bank_id, started_at) VALUES (:uid, :bid, :now)')
                    ->execute([':uid' => $user['id'], ':bid' => $bankId, ':now' => $now]);
            }
            $timeRemaining = $timeLimit;
        } else {
            // Timer already running
            $startedAt = strtotime($progress['started_at']);
            $now = time();
            $elapsed = $now - $startedAt;
            $timeRemaining = max(0, $timeLimit - $elapsed);

            if ($timeRemaining <= 0) {
                $timeExpired = true;
            }
        }
    }

    // Check if time expired
    if ($timeExpired) {
        // Count total puzzles for display
        $countStmt = $pdo->prepare('SELECT COUNT(*) as cnt FROM puzzles WHERE bank_id = :bid');
        $countStmt->execute([':bid' => $bankId]);
        $count = (int) $countStmt->fetch()['cnt'];

        send_json(200, [
            'success' => true,
            'completed' => true,
            'message' => "Time's up! You completed " . $currentIndex . " puzzles.",
            'totalPuzzles' => $count,
            'currentIndex' => $currentIndex,
            'timeLimit' => $timeLimit,
            'timeRemaining' => 0
        ]);
    }

    // Get the puzzle at current index
    $puzzleStmt = $pdo->prepare("
        SELECT p.id, p.fen, p.correct_move, p.hint, p.instruction, p.explanation,
               (SELECT COUNT(*) FROM puzzles WHERE bank_id = :bid) as total_puzzles
        FROM puzzles p
        WHERE p.bank_id = :bid2
        ORDER BY p.id
        LIMIT 1 OFFSET :offset
    ");
    $puzzleStmt->bindValue(':bid', $bankId, PDO::PARAM_INT);
    $puzzleStmt->bindValue(':bid2', $bankId, PDO::PARAM_INT);
    $puzzleStmt->bindValue(':offset', $currentIndex, PDO::PARAM_INT);
    $puzzleStmt->execute();
    $puzzle = $puzzleStmt->fetch();

    if (!$puzzle) {
        // Check if bank is completed
        $countStmt = $pdo->prepare('SELECT COUNT(*) as cnt FROM puzzles WHERE bank_id = :bid');
        $countStmt->execute([':bid' => $bankId]);
        $count = (int) $countStmt->fetch()['cnt'];

        if ($currentIndex >= $count) {
            send_json(200, [
                'success' => true,
                'completed' => true,
                'message' => 'You have completed all puzzles in this bank!',
                'totalPuzzles' => $count,
                'currentIndex' => $currentIndex,
                'timeLimit' => $timeLimit,
                'timeRemaining' => $timeRemaining
            ]);
        }

        send_json(404, ['success' => false, 'error' => 'No puzzle found']);
    }

    send_json(200, [
        'success' => true,
        'puzzle' => [
            'id' => (int) $puzzle['id'],
            'fen' => $puzzle['fen'],
            'correctMove' => $puzzle['correct_move'],
            'hint' => $puzzle['hint'],
            'instruction' => $puzzle['instruction'],
            'explanation' => $puzzle['explanation'],
            'bankName' => $bank['name']
        ],
        'progress' => [
            'current' => $currentIndex + 1,
            'total' => (int) $puzzle['total_puzzles']
        ],
        'timeLimit' => $timeLimit,
        'timeRemaining' => $timeRemaining
    ]);

} catch (Throwable $e) {
    error_log("Next puzzle error: " . $e->getMessage());
    send_json(500, ['success' => false, 'error' => 'Failed to fetch puzzle']);
}

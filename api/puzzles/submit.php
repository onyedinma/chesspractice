<?php
/**
 * Puzzles API - Submit Answer
 * POST /api/puzzles/submit.php
 */
require_once __DIR__ . '/../init.php';

try {
    $pdo = get_pdo();
    $user = require_auth($pdo);

    $body = read_json_body();
    $puzzleId = (int) ($body['puzzle_id'] ?? 0);
    $studentMove = trim($body['move'] ?? '');
    $timeTaken = isset($body['time_taken']) ? (int) $body['time_taken'] : null;
    $sessionTime = isset($body['session_time']) ? (int) $body['session_time'] : null;

    if ($puzzleId <= 0 || $studentMove === '') {
        send_json(400, ['success' => false, 'error' => 'puzzle_id and move are required']);
    }

    // Get puzzle with correct answer
    $puzzleStmt = $pdo->prepare('SELECT id, bank_id, correct_move, fen FROM puzzles WHERE id = :pid');
    $puzzleStmt->execute([':pid' => $puzzleId]);
    $puzzle = $puzzleStmt->fetch();

    if (!$puzzle) {
        send_json(404, ['success' => false, 'error' => 'Puzzle not found']);
    }

    // Normalize moves for comparison (handle different formats like Nf3, g1f3, etc.)
    $correctMove = strtolower(trim($puzzle['correct_move']));
    $submittedMove = strtolower(trim($studentMove));

    // Check if correct
    $isCorrect = ($submittedMove === $correctMove) ||
        (str_replace('+', '', $submittedMove) === str_replace('+', '', $correctMove)) ||
        (str_replace('#', '', $submittedMove) === str_replace('#', '', $correctMove));

    $bankId = (int) $puzzle['bank_id'];

    // Get bank time limit
    $bankStmt = $pdo->prepare('SELECT time_limit_seconds FROM puzzle_banks WHERE id = :bid');
    $bankStmt->execute([':bid' => $bankId]);
    $bankInfo = $bankStmt->fetch();
    $timeLimitSeconds = $bankInfo ? (int) $bankInfo['time_limit_seconds'] : 0;
    $isTimedMode = $timeLimitSeconds > 0;

    // Record attempt
    // time_taken_seconds stores INDIVIDUAL puzzle time
    // session_time_seconds stores CUMULATIVE session time (initially current, then retroactively updated)
    $attemptStmt = $pdo->prepare('INSERT INTO puzzle_attempts (user_id, puzzle_id, student_move, is_correct, time_taken_seconds, session_time_seconds) VALUES (:uid, :pid, :move, :correct, :time_taken, :session_time)');
    $attemptStmt->execute([
        ':uid' => $user['id'],
        ':pid' => $puzzleId,
        ':move' => $studentMove,
        ':correct' => $isCorrect ? 1 : 0,
        ':time_taken' => $timeTaken,
        ':session_time' => $sessionTime
    ]);

    // If timed mode, retroactively update ALL attempts in this session to the current cumulative time
    // We update session_time_seconds for all related attempts
    if ($isTimedMode && $sessionTime !== null) {
        $progStmt = $pdo->prepare('SELECT started_at FROM student_progress WHERE user_id = :uid AND bank_id = :bid');
        $progStmt->execute([':uid' => $user['id'], ':bid' => $bankId]);
        $progRow = $progStmt->fetch();

        if ($progRow && $progRow['started_at']) {
            $startedAt = $progRow['started_at'];
            // Update all attempts that happened after the session started
            $retroStmt = $pdo->prepare("
                UPDATE puzzle_attempts pa
                JOIN puzzles p ON p.id = pa.puzzle_id
                SET pa.session_time_seconds = :sessionTime
                WHERE pa.user_id = :uid 
                AND p.bank_id = :bid 
                AND pa.attempted_at >= :startedAt
            ");
            $retroStmt->execute([
                ':sessionTime' => $sessionTime,
                ':uid' => $user['id'],
                ':bid' => $bankId,
                ':startedAt' => $startedAt
            ]);
        }
    }

    // Update or create progress
    // ALWAYS move to next puzzle after an attempt (regardless of correctness)
    // This prevents getting stuck on puzzles
    $shouldAdvance = true;
    $advanceAmount = 1;

    // Get current progress to ensure we only advance if this is the current puzzle
    $currProgStmt = $pdo->prepare('SELECT current_puzzle_index FROM student_progress WHERE user_id = :uid AND bank_id = :bid');
    $currProgStmt->execute([':uid' => $user['id'], ':bid' => $bankId]);
    $currRow = $currProgStmt->fetch();
    $currentIndex = $currRow ? (int) $currRow['current_puzzle_index'] : 0;

    // Get the expected puzzle ID at this index
    $expectedStmt = $pdo->prepare("SELECT id FROM puzzles WHERE bank_id = :bid ORDER BY id LIMIT 1 OFFSET :offset");
    $expectedStmt->execute([':bid' => $bankId, ':offset' => $currentIndex]);
    $expectedId = $expectedStmt->fetchColumn();

    $isCurrentPuzzle = ($expectedId && $puzzleId == $expectedId);

    if ($isCurrentPuzzle) {
        // Normal flow: Current puzzle. Update stats and advance index if applicable.
        $progressStmt = $pdo->prepare("
            INSERT INTO student_progress (user_id, bank_id, total_attempted, total_correct, current_puzzle_index)
            VALUES (:uid, :bid, 1, :correct, :nextIndex)
            ON DUPLICATE KEY UPDATE 
                total_attempted = total_attempted + 1,
                total_correct = total_correct + :correct2,
                current_puzzle_index = current_puzzle_index + :advance
        ");
        $progressStmt->execute([
            ':uid' => $user['id'],
            ':bid' => $bankId,
            ':correct' => $isCorrect ? 1 : 0,
            ':nextIndex' => $advanceAmount,
            ':correct2' => $isCorrect ? 1 : 0,
            ':advance' => $advanceAmount
        ]);
    } else {
        // Out of order attempt (Retry or old puzzle)
        // Check if this was the FIRST time solving this puzzle correctly to award points
        $creditAmount = 0;
        if ($isCorrect) {
            // Count correct attempts for this puzzle by this user
            // Since we ALREADY inserted the current attempt above, count should be >= 1
            $checkSolvedStmt = $pdo->prepare("SELECT COUNT(*) FROM puzzle_attempts WHERE user_id = :uid AND puzzle_id = :pid AND is_correct = 1");
            $checkSolvedStmt->execute([':uid' => $user['id'], ':pid' => $puzzleId]);
            $correctCount = (int) $checkSolvedStmt->fetchColumn();

            // If count is exactly 1, it means this is the first correct solve! Award credit.
            if ($correctCount === 1) {
                $creditAmount = 1;
            }
        }

        // Update stats but DO NOT change current_puzzle_index
        $updateStatsStmt = $pdo->prepare("
            INSERT INTO student_progress (user_id, bank_id, total_attempted, total_correct, current_puzzle_index)
            VALUES (:uid, :bid, 1, :credit, 0)
            ON DUPLICATE KEY UPDATE 
                total_attempted = total_attempted + 1,
                total_correct = total_correct + :credit2
        ");
        $updateStatsStmt->execute([
            ':uid' => $user['id'],
            ':bid' => $bankId,
            ':credit' => $creditAmount,
            ':credit2' => $creditAmount
        ]);
    }

    // Get updated progress for response
    $currentProgress = $pdo->prepare('SELECT current_puzzle_index, total_attempted, total_correct FROM student_progress WHERE user_id = :uid AND bank_id = :bid');
    $currentProgress->execute([':uid' => $user['id'], ':bid' => $bankId]);
    $progress = $currentProgress->fetch();

    send_json(200, [
        'success' => true,
        'correct' => $isCorrect,
        'correctMove' => $puzzle['correct_move'],
        'progress' => [
            'currentIndex' => (int) ($progress['current_puzzle_index'] ?? 0),
            'totalAttempted' => (int) ($progress['total_attempted'] ?? 0),
            'totalCorrect' => (int) ($progress['total_correct'] ?? 0)
        ]
    ]);

} catch (Throwable $e) {
    error_log("Submit answer error: " . $e->getMessage());
    send_json(500, ['success' => false, 'error' => 'Failed to submit answer']);
}

<?php
/**
 * Puzzles API - Reset Bank Progress
 * POST /api/puzzles/reset.php
 */
require_once __DIR__ . '/../init.php';

try {
    $pdo = get_pdo();
    $user = require_auth($pdo);

    $body = read_json_body();
    $bankId = (int) ($body['bank_id'] ?? 0);

    if ($bankId <= 0) {
        send_json(400, ['success' => false, 'error' => 'bank_id is required']);
    }

    // Reset progress for this user and bank
    // We update to 0 instead of deleting to preserve the record that they have interacted with it?
    // Or we keep it simple. Let's update to 0.
    // Also reset started_at for timed modes.
    $stmt = $pdo->prepare("
        UPDATE student_progress 
        SET current_puzzle_index = 0, 
            total_correct = 0, 
            total_attempted = 0,
            started_at = NULL
        WHERE user_id = :uid AND bank_id = :bid
    ");
    $stmt->execute([':uid' => $user['id'], ':bid' => $bankId]);

    // Note: We DO NOT delete from puzzle_attempts. History remains.

    send_json(200, ['success' => true]);

} catch (Throwable $e) {
    error_log("Reset progress error: " . $e->getMessage());
    send_json(500, ['success' => false, 'error' => 'Failed to reset progress']);
}

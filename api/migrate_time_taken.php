<?php
require_once __DIR__ . '/init.php';

try {
    $pdo = get_pdo();

    // Check if column exists
    $stmt = $pdo->prepare("
        SELECT count(*) 
        FROM information_schema.COLUMNS 
        WHERE TABLE_SCHEMA = :db 
        AND TABLE_NAME = 'puzzle_attempts' 
        AND COLUMN_NAME = 'time_remaining_seconds'
    ");
    $stmt->execute([':db' => 'chesspractice']);
    $exists = $stmt->fetchColumn() > 0;

    if ($exists) {
        $pdo->exec("ALTER TABLE puzzle_attempts CHANGE time_remaining_seconds time_taken_seconds INT DEFAULT NULL");
        echo "Column renamed to 'time_taken_seconds' successfully.\n";
    } else {
        // Check if already renamed
        $stmt2 = $pdo->prepare("
            SELECT count(*) 
            FROM information_schema.COLUMNS 
            WHERE TABLE_SCHEMA = :db 
            AND TABLE_NAME = 'puzzle_attempts' 
            AND COLUMN_NAME = 'time_taken_seconds'
        ");
        $stmt2->execute([':db' => 'chesspractice']);
        $exists2 = $stmt2->fetchColumn() > 0;

        if ($exists2) {
            echo "Column 'time_taken_seconds' already exists.\n";
        } else {
            $pdo->exec("ALTER TABLE puzzle_attempts ADD COLUMN time_taken_seconds INT DEFAULT NULL");
            echo "Column 'time_taken_seconds' added successfully.\n";
        }
    }

} catch (PDOException $e) {
    echo "Migration failed: " . $e->getMessage() . "\n";
}

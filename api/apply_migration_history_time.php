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

    if (!$exists) {
        $pdo->exec("ALTER TABLE puzzle_attempts ADD COLUMN time_remaining_seconds INT DEFAULT NULL");
        echo "Column 'time_remaining_seconds' added successfully.\n";
    } else {
        echo "Column 'time_remaining_seconds' already exists.\n";
    }

} catch (PDOException $e) {
    echo "Migration failed: " . $e->getMessage() . "\n";
}

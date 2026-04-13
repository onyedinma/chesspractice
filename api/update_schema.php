<?php
/**
 * Update schema script - adds missing columns to existing tables
 * Run this if you already have the database set up but are missing new columns
 */

require_once __DIR__ . '/init.php';

try {
    $pdo = get_pdo();

    echo "Checking and updating puzzles table...\n";

    // Check if instruction column exists
    $result = $pdo->query("SHOW COLUMNS FROM puzzles LIKE 'instruction'");
    if ($result->rowCount() === 0) {
        $pdo->exec("ALTER TABLE puzzles ADD COLUMN instruction TEXT AFTER hint");
        echo "Added 'instruction' column\n";
    } else {
        echo "'instruction' column already exists\n";
    }

    // Check if explanation column exists
    $result = $pdo->query("SHOW COLUMNS FROM puzzles LIKE 'explanation'");
    if ($result->rowCount() === 0) {
        $pdo->exec("ALTER TABLE puzzles ADD COLUMN explanation TEXT AFTER instruction");
        echo "Added 'explanation' column\n";
    } else {
        echo "'explanation' column already exists\n";
    }

    echo "\nSchema update complete!\n";
    echo json_encode(['success' => true, 'message' => 'Schema updated successfully']);

} catch (PDOException $e) {
    echo "Error: " . $e->getMessage() . "\n";
    echo json_encode(['success' => false, 'error' => $e->getMessage()]);
}

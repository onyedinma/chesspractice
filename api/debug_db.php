<?php
// C:\xampp\htdocs\chesspractice\api\debug_db.php
require_once __DIR__ . '/init.php';

try {
    echo "Attempting DB connection...\n";
    $pdo = get_pdo();
    echo "DB Connection Successful.\n";

    echo "Checking for 'users' table...\n";
    $stmt = $pdo->query("SHOW TABLES LIKE 'users'");
    if ($stmt->rowCount() > 0) {
        echo "Table 'users' exists.\n";
        
        $stmt = $pdo->query("SELECT id, username, email, role FROM users");
        $users = $stmt->fetchAll();
        echo "Found " . count($users) . " users:\n";
        print_r($users);
    } else {
        echo "Table 'users' DOES NOT exist.\n";
    }

} catch (Throwable $e) {
    echo "Error: " . $e->getMessage() . "\n";
}

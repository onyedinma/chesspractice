<?php
require_once __DIR__ . '/../init.php';

// Only allow GET requests
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

if (!isset($_GET['bank_id'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Missing bank_id parameter']);
    exit;
}

$bankId = (int) $_GET['bank_id'];

try {
    $pdo = get_pdo();

    // Get all puzzles for this bank
    $stmt = $pdo->prepare("
        SELECT id, bank_id, fen, correct_move as solution, hint, instruction, explanation, created_at 
        FROM puzzles 
        WHERE bank_id = ? 
        ORDER BY id ASC
    ");
    $stmt->execute([$bankId]);
    $puzzles = $stmt->fetchAll();

    echo json_encode([
        'success' => true,
        'puzzles' => $puzzles,
        'count' => count($puzzles)
    ]);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
}

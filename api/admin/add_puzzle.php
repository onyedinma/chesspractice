<?php
require_once __DIR__ . '/../init.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

$data = json_decode(file_get_contents('php://input'), true);

if (!isset($data['bank_id']) || !isset($data['fen']) || !isset($data['solution'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Missing required fields']);
    exit;
}

try {
    $pdo = get_pdo();

    $stmt = $pdo->prepare("INSERT INTO puzzles (bank_id, fen, correct_move, hint, instruction, explanation) VALUES (?, ?, ?, ?, ?, ?)");

    $stmt->execute([
        $data['bank_id'],
        $data['fen'],
        $data['solution'],
        $data['hint'] ?? null,
        $data['instruction'] ?? null,
        $data['explanation'] ?? null
    ]);

    echo json_encode(['success' => true, 'id' => $pdo->lastInsertId()]);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
}

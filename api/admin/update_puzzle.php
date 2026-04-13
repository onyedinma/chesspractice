<?php
require_once __DIR__ . '/../init.php';

// Only allow POST requests
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

$data = json_decode(file_get_contents('php://input'), true);

if (!isset($data['puzzle_id'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Missing puzzle_id']);
    exit;
}

$puzzleId = (int) $data['puzzle_id'];

try {
    $pdo = get_pdo();

    // Build dynamic update query based on provided fields
    $updates = [];
    $params = [];

    if (isset($data['fen'])) {
        $updates[] = 'fen = ?';
        $params[] = $data['fen'];
    }
    if (isset($data['solution'])) {
        $updates[] = 'correct_move = ?';
        $params[] = $data['solution'];
    }
    if (array_key_exists('hint', $data)) {
        $updates[] = 'hint = ?';
        $params[] = $data['hint'];
    }
    if (array_key_exists('instruction', $data)) {
        $updates[] = 'instruction = ?';
        $params[] = $data['instruction'];
    }
    if (array_key_exists('explanation', $data)) {
        $updates[] = 'explanation = ?';
        $params[] = $data['explanation'];
    }

    if (empty($updates)) {
        http_response_code(400);
        echo json_encode(['error' => 'No fields to update']);
        exit;
    }

    $params[] = $puzzleId;
    $sql = "UPDATE puzzles SET " . implode(', ', $updates) . " WHERE id = ?";

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);

    if ($stmt->rowCount() === 0) {
        http_response_code(404);
        echo json_encode(['error' => 'Puzzle not found']);
        exit;
    }

    echo json_encode(['success' => true, 'message' => 'Puzzle updated']);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
}

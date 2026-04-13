<?php
require_once __DIR__ . '/../init.php';

// Allow POST or DELETE requests
if ($_SERVER['REQUEST_METHOD'] !== 'POST' && $_SERVER['REQUEST_METHOD'] !== 'DELETE') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

// Get JSON input
$data = json_decode(file_get_contents('php://input'), true);

if (!isset($data['puzzle_id'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Missing puzzle_id']);
    exit;
}

$puzzleId = (int) $data['puzzle_id'];

try {
    $pdo = get_pdo();

    // Delete the puzzle
    $stmt = $pdo->prepare("DELETE FROM puzzles WHERE id = ?");
    $stmt->execute([$puzzleId]);

    if ($stmt->rowCount() === 0) {
        http_response_code(404);
        echo json_encode(['error' => 'Puzzle not found']);
        exit;
    }

    echo json_encode(['success' => true, 'message' => 'Puzzle deleted']);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
}

<?php
require_once __DIR__ . '/../init.php';

// Only allow POST requests
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

// Get JSON input
$data = json_decode(file_get_contents('php://input'), true);

if (!isset($data['name']) || !isset($data['description'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Missing required fields']);
    exit;
}

try {
    $pdo = get_pdo();

    // Authorization check (simple role check based on session/token if implemented, 
    // but for now relying on frontend protection + maybe simple header check if strict)
    // In a real app, we'd verify the JWT/Session here.

    $stmt = $pdo->prepare("INSERT INTO puzzle_banks (name, description, difficulty, time_limit_seconds, created_by) VALUES (?, ?, ?, ?, ?)");

    // Defaulting created_by to 1 (Admin) for now, or fetch from session if available
    $adminId = 1;

    $stmt->execute([
        $data['name'],
        $data['description'],
        $data['difficulty'] ?? 'medium',
        (int) ($data['timeLimit'] ?? 0),
        $adminId
    ]);

    echo json_encode(['success' => true, 'id' => $pdo->lastInsertId()]);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
}

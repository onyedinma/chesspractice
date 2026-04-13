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

if (!isset($data['bank_id'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Missing bank_id']);
    exit;
}

$bankId = (int) $data['bank_id'];

try {
    $pdo = get_pdo();

    // Start transaction to ensure both deletes succeed or fail together
    $pdo->beginTransaction();

    // Soft delete the bank (set is_active = 0)
    // We do NOT delete puzzles so that student history is preserved
    $stmt = $pdo->prepare("UPDATE puzzle_banks SET is_active = 0 WHERE id = ?");
    $stmt->execute([$bankId]);
    $deletedBanks = $stmt->rowCount();

    if ($deletedBanks === 0) {
        $pdo->rollBack();
        http_response_code(404);
        echo json_encode(['error' => 'Bank not found']);
        exit;
    }

    $pdo->commit();

    echo json_encode([
        'success' => true,
        'message' => "Bank deleted successfully"
    ]);

} catch (PDOException $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    http_response_code(500);
    echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
}

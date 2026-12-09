
<?php
require_once __DIR__ . '/_auth.php';

$user = require_login();

$boardId = (int)($_GET['board_id'] ?? 0);

if ($boardId <= 0) {
    json_out(['error' => 'A valid board ID is required'], 400);
}

// Check if the user can access this board
$access = db()->prepare(
    'SELECT id FROM boards
     WHERE id = ?
     AND (
         owner_id = ?
         OR EXISTS (
             SELECT 1 FROM board_members
             WHERE board_id = boards.id AND user_id = ?
         )
     )'
);

$access->execute([$boardId, $user['id'], $user['id']]);

if (!$access->fetch()) {
    json_out(['error' => 'Board not found or access denied'], 404);
}

// Count open cards assigned to each member
$counts = db()->prepare(
    "SELECT u.id, u.full_name,
            COUNT(c.id) AS open_cards
     FROM board_members bm
     INNER JOIN users u ON u.id = bm.user_id
     LEFT JOIN cards c
        ON c.assigned_to = u.id
        AND c.board_id = bm.board_id
        AND c.status != 'Done'
     WHERE bm.board_id = ?
     GROUP BY u.id, u.full_name
     ORDER BY u.full_name"
);

$counts->execute([$boardId]);

$memberCounts = $counts->fetchAll();

// Get overdue cards
$overdue = db()->prepare(
    "SELECT c.id, c.title, c.status, c.due_date,
            u.full_name AS assigned_member
     FROM cards c
     LEFT JOIN users u ON u.id = c.assigned_to
     WHERE c.board_id = ?
     AND c.due_date < CURDATE()
     AND c.status != 'Done'
     ORDER BY c.due_date ASC"
);

$overdue->execute([$boardId]);

$overdueCards = $overdue->fetchAll();

json_out([
    'member_open_cards' => $memberCounts,
    'overdue_cards' => $overdueCards
]);

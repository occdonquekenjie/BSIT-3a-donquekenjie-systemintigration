
<?php
require_once __DIR__ . '/_auth.php';

// Check if the logged-in user owns a board.
function require_board_owner(int $boardId): array
{
    $user = require_role('owner');

    $stmt = db()->prepare(
        'SELECT id FROM boards WHERE id = ? AND owner_id = ?'
    );
    $stmt->execute([$boardId, $user['id']]);

    if (!$stmt->fetch()) {
        json_out(['error' => 'Only the board owner can manage this board'], 403);
    }

    return $user;
}

// Check if the user can access a board.
function require_board_access(int $boardId): array
{
    $user = require_login();

    $stmt = db()->prepare(
        'SELECT id FROM boards
         WHERE id = ?
         AND (
             owner_id = ?
             OR id IN (
                 SELECT board_id FROM board_members WHERE user_id = ?
             )
         )'
    );

    $stmt->execute([$boardId, $user['id'], $user['id']]);

    if (!$stmt->fetch()) {
        json_out(['error' => 'You do not have access to this board'], 403);
    }

    return $user;
}

// Check if the user can access a task card.
function require_card_access(int $cardId): array
{
    $stmt = db()->prepare(
        'SELECT board_id FROM cards WHERE id = ?'
    );
    $stmt->execute([$cardId]);

    $card = $stmt->fetch();

    if (!$card) {
        json_out(['error' => 'Card not found'], 404);
    }

    return require_board_access((int)$card['board_id']);
}

// Check if the user can move a card on their board.
function require_assigned_card(int $cardId): array
{
    return require_card_access($cardId);
}

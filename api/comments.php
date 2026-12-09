
<?php
require_once __DIR__ . '/_auth.php';

$user = require_login();
$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {

    // GET: View comments for a card
    case 'GET':
        $cardId = (int)($_GET['card_id'] ?? 0);

        if ($cardId <= 0) {
            json_out(['error' => 'A valid card ID is required'], 400);
        }

        $stmt = db()->prepare(
            'SELECT c.id, c.card_id, c.user_id, c.content,
                    c.created_at, u.full_name
             FROM comments c
             INNER JOIN users u ON u.id = c.user_id
             INNER JOIN cards ca ON ca.id = c.card_id
             INNER JOIN boards b ON b.id = ca.board_id
             WHERE c.card_id = ?
             AND (
                 b.owner_id = ?
                 OR EXISTS (
                     SELECT 1 FROM board_members bm
                     WHERE bm.board_id = b.id
                     AND bm.user_id = ?
                 )
             )
             ORDER BY c.created_at ASC'
        );

        $stmt->execute([$cardId, $user['id'], $user['id']]);

        json_out($stmt->fetchAll());

    // POST: Add a comment
    case 'POST':
        $data = json_in();

        $cardId = (int)($data['card_id'] ?? 0);
        $content = trim((string)($data['content'] ?? ''));

        if ($cardId <= 0 || $content === '') {
            json_out(['error' => 'Card ID and comment are required'], 422);
        }

        $access = db()->prepare(
            'SELECT ca.id
             FROM cards ca
             INNER JOIN boards b ON b.id = ca.board_id
             WHERE ca.id = ?
             AND (
                 b.owner_id = ?
                 OR EXISTS (
                     SELECT 1 FROM board_members bm
                     WHERE bm.board_id = b.id
                     AND bm.user_id = ?
                 )
             )'
        );

        $access->execute([$cardId, $user['id'], $user['id']]);

        if (!$access->fetch()) {
            json_out(['error' => 'Card not found or access denied'], 404);
        }

        $stmt = db()->prepare(
            'INSERT INTO comments (card_id, user_id, content)
             VALUES (?, ?, ?)'
        );

        $stmt->execute([$cardId, $user['id'], $content]);

        json_out([
            'message' => 'Comment added successfully',
            'id' => (int)db()->lastInsertId()
        ], 201);

    // PUT: Edit a comment
    case 'PUT':
        $id = (int)($_GET['id'] ?? 0);
        $data = json_in();

        $content = trim((string)($data['content'] ?? ''));

        if ($id <= 0 || $content === '') {
            json_out(['error' => 'Valid comment ID and content are required'], 422);
        }

        $check = db()->prepare(
            'SELECT c.id
             FROM comments c
             INNER JOIN cards ca ON ca.id = c.card_id
             INNER JOIN boards b ON b.id = ca.board_id
             WHERE c.id = ?
             AND (
                 c.user_id = ?
                 OR b.owner_id = ?
             )'
        );

        $check->execute([$id, $user['id'], $user['id']]);

        if (!$check->fetch()) {
            json_out(['error' => 'Comment not found or access denied'], 404);
        }

        $stmt = db()->prepare(
            'UPDATE comments
             SET content = ?
             WHERE id = ?'
        );

        $stmt->execute([$content, $id]);

        json_out(['message' => 'Comment updated successfully']);

    // DELETE: Delete a comment
    case 'DELETE':
        $id = (int)($_GET['id'] ?? 0);

        if ($id <= 0) {
            json_out(['error' => 'A valid comment ID is required'], 400);
        }

        $stmt = db()->prepare(
            'DELETE c FROM comments c
             INNER JOIN cards ca ON ca.id = c.card_id
             INNER JOIN boards b ON b.id = ca.board_id
             WHERE c.id = ?
             AND (
                 c.user_id = ?
                 OR b.owner_id = ?
             )'
        );

        $stmt->execute([$id, $user['id'], $user['id']]);

        if ($stmt->rowCount() === 0) {
            json_out(['error' => 'Comment not found or access denied'], 404);
        }

        json_out(['message' => 'Comment deleted successfully']);

    default:
        json_out(['error' => 'Method not allowed'], 405);
}


<?php
require_once __DIR__ . '/_auth.php';

$user = require_login();
$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {

    // GET: View board members
    case 'GET':
        $boardId = (int)($_GET['board_id'] ?? 0);

        if ($boardId <= 0) {
            json_out(['error' => 'A valid board ID is required'], 400);
        }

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

        $stmt = db()->prepare(
            'SELECT u.id, u.full_name, u.email, u.role
             FROM users u
             INNER JOIN boards b ON b.owner_id = u.id
             WHERE b.id = ?

             UNION

             SELECT u.id, u.full_name, u.email, u.role
             FROM users u
             INNER JOIN board_members bm ON bm.user_id = u.id
             WHERE bm.board_id = ?

             ORDER BY full_name'
        );

        $stmt->execute([$boardId, $boardId]);

        json_out($stmt->fetchAll());

    // POST: Add a member to a board
    case 'POST':
        require_role('owner');

        $data = json_in();

        $boardId = (int)($data['board_id'] ?? 0);
        $memberId = (int)($data['user_id'] ?? 0);

        if ($boardId <= 0 || $memberId <= 0) {
            json_out(['error' => 'Board ID and user ID are required'], 422);
        }

        $board = db()->prepare(
            'SELECT id FROM boards
             WHERE id = ? AND owner_id = ?'
        );

        $board->execute([$boardId, $user['id']]);

        if (!$board->fetch()) {
            json_out(['error' => 'Board not found or you are not its owner'], 404);
        }

        $member = db()->prepare(
            "SELECT id FROM users
             WHERE id = ? AND role = 'member'"
        );

        $member->execute([$memberId]);

        if (!$member->fetch()) {
            json_out(['error' => 'Member account not found'], 404);
        }

        $existing = db()->prepare(
            'SELECT id FROM board_members
             WHERE board_id = ? AND user_id = ?'
        );

        $existing->execute([$boardId, $memberId]);

        if ($existing->fetch()) {
            json_out(['error' => 'This member is already in the board'], 409);
        }

        $stmt = db()->prepare(
            'INSERT INTO board_members (board_id, user_id)
             VALUES (?, ?)'
        );

        $stmt->execute([$boardId, $memberId]);

        json_out(['message' => 'Member added successfully'], 201);

    // DELETE: Remove a member from a board
    case 'DELETE':
        require_role('owner');

        $boardId = (int)($_GET['board_id'] ?? 0);
        $memberId = (int)($_GET['user_id'] ?? 0);

        if ($boardId <= 0 || $memberId <= 0) {
            json_out(['error' => 'Board ID and user ID are required'], 400);
        }

        $board = db()->prepare(
            'SELECT id FROM boards
             WHERE id = ? AND owner_id = ?'
        );

        $board->execute([$boardId, $user['id']]);

        if (!$board->fetch()) {
            json_out(['error' => 'Board not found or you are not its owner'], 404);
        }

        $stmt = db()->prepare(
            'DELETE FROM board_members
             WHERE board_id = ? AND user_id = ?'
        );

        $stmt->execute([$boardId, $memberId]);

        if ($stmt->rowCount() === 0) {
            json_out(['error' => 'Member was not found in this board'], 404);
        }

        json_out(['message' => 'Member removed successfully']);

    default:
        json_out(['error' => 'Method not allowed'], 405);
}


<?php
require_once __DIR__ . '/_auth.php';
require_once __DIR__ . '/_rules.php';

$user = require_login();
$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        $boardId = (int)($_GET['board_id'] ?? 0);

        if ($user['role'] === 'owner') {
            $sql = 'SELECT c.*, u.full_name AS assignee_name
                    FROM cards c
                    INNER JOIN users u ON u.id = c.assigned_to
                    INNER JOIN boards b ON b.id = c.board_id
                    WHERE b.owner_id = ?';
            $params = [$user['id']];
        } else {
            $sql = 'SELECT c.*, u.full_name AS assignee_name
                    FROM cards c
                    INNER JOIN users u ON u.id = c.assigned_to
                    INNER JOIN board_members bm ON bm.board_id = c.board_id
                    WHERE bm.user_id = ?';
            $params = [$user['id']];
        }

        if ($boardId > 0) {
            $sql .= ' AND c.board_id = ?';
            $params[] = $boardId;
        }

        $sql .= ' ORDER BY c.due_date ASC';

        $stmt = db()->prepare($sql);
        $stmt->execute($params);

        json_out($stmt->fetchAll());

    case 'POST':
        require_role('owner');

        $data = json_in();
        $boardId = (int)($data['board_id'] ?? 0);
        $title = trim((string)($data['title'] ?? ''));
        $description = trim((string)($data['description'] ?? ''));
        $dueDate = (string)($data['due_date'] ?? '');
        $assignedTo = (int)($data['assigned_to'] ?? 0);
        $status = (string)($data['status'] ?? 'To do');

        if ($boardId <= 0 || $title === '' || mb_strlen($title) > 200 ||
            $dueDate === '' || $assignedTo <= 0) {
            json_out(['error' => 'Board, title, due date and assignee are required'], 422);
        }

        if (!in_array($status, ['To do', 'Doing', 'Done'], true)) {
            json_out(['error' => 'Invalid card status'], 422);
        }

        $check = db()->prepare(
            'SELECT id FROM boards WHERE id = ? AND owner_id = ?'
        );
        $check->execute([$boardId, $user['id']]);

        if (!$check->fetch()) {
            json_out(['error' => 'Board not found or you are not its owner'], 403);
        }

        $check = db()->prepare(
            'SELECT id FROM board_members WHERE board_id = ? AND user_id = ?'
        );
        $check->execute([$boardId, $assignedTo]);

        if (!$check->fetch()) {
            json_out(['error' => 'Assignee must belong to this board'], 409);
        }

        $stmt = db()->prepare(
            'INSERT INTO cards
             (board_id, title, description, status, due_date, assigned_to)
             VALUES (?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $boardId, $title, $description, $status, $dueDate, $assignedTo
        ]);

        json_out([
            'message' => 'Card created successfully',
            'id' => (int)db()->lastInsertId()
        ], 201);

    case 'PUT':
        $id = (int)($_GET['id'] ?? 0);
        $data = json_in();

        if ($id <= 0) {
            json_out(['error' => 'Valid card ID is required'], 400);
        }

        $check = db()->prepare(
            'SELECT c.*, b.owner_id
             FROM cards c
             INNER JOIN boards b ON b.id = c.board_id
             LEFT JOIN board_members bm
             ON bm.board_id = c.board_id AND bm.user_id = ?
             WHERE c.id = ? AND (b.owner_id = ? OR bm.user_id = ?)'
        );
        $check->execute([
            $user['id'], $id, $user['id'], $user['id']
        ]);
        $card = $check->fetch();

        if (!$card) {
            json_out(['error' => 'Card not found or access denied'], 404);
        }

        if ($user['role'] === 'owner') {
            if ((int)$card['owner_id'] !== (int)$user['id']) {
                json_out(['error' => 'You are not the board owner'], 403);
            }

            $title = trim((string)($data['title'] ?? ''));
            $description = trim((string)($data['description'] ?? ''));
            $dueDate = (string)($data['due_date'] ?? '');
            $assignedTo = (int)($data['assigned_to'] ?? 0);
            $status = (string)($data['status'] ?? '');

            if ($title === '' || mb_strlen($title) > 200 ||
                $dueDate === '' || $assignedTo <= 0) {
                json_out(['error' => 'Title, due date and assignee are required'], 422);
            }

            if (!in_array($status, ['To do', 'Doing', 'Done'], true)) {
                json_out(['error' => 'Invalid card status'], 422);
            }

            $check = db()->prepare(
                'SELECT id FROM board_members WHERE board_id = ? AND user_id = ?'
            );
            $check->execute([$card['board_id'], $assignedTo]);

            if (!$check->fetch()) {
                json_out(['error' => 'Assignee must belong to this board'], 409);
            }

            $stmt = db()->prepare(
                'UPDATE cards
                 SET title = ?, description = ?, due_date = ?,
                     assigned_to = ?, status = ?
                 WHERE id = ?'
            );
            $stmt->execute([
                $title, $description, $dueDate,
                $assignedTo, $status, $id
            ]);
        } else {
            $status = (string)($data['status'] ?? '');

        // Members can move any card on boards they belong to.

            if (!in_array($status, ['To do', 'Doing', 'Done'], true)) {
                json_out(['error' => 'Invalid card status'], 422);
            }

            $stmt = db()->prepare(
                'UPDATE cards SET status = ? WHERE id = ?'
            );
            $stmt->execute([$status, $id]);
        }

        json_out(['message' => 'Card updated successfully']);

    case 'DELETE':
        require_role('owner');

        $id = (int)($_GET['id'] ?? 0);

        if ($id <= 0) {
            json_out(['error' => 'Valid card ID is required'], 400);
        }

        $stmt = db()->prepare(
            'DELETE c FROM cards c
             INNER JOIN boards b ON b.id = c.board_id
             WHERE c.id = ? AND b.owner_id = ?'
        );
        $stmt->execute([$id, $user['id']]);

        if ($stmt->rowCount() === 0) {
            json_out(['error' => 'Card not found or access denied'], 404);
        }

        json_out(['message' => 'Card deleted successfully']);

    default:
        json_out(['error' => 'Method not allowed'], 405);
}

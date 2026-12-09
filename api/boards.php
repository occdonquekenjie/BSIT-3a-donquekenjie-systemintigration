
<?php
require_once __DIR__ . '/_auth.php';
require_once __DIR__ . '/_rules.php';

$user = require_login();
$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        if ($user['role'] === 'owner') {
            $stmt = db()->prepare(
                'SELECT id, title, description, owner_id, created_at
                 FROM boards
                 WHERE owner_id = ?
                 ORDER BY id DESC'
            );
            $stmt->execute([$user['id']]);
        } else {
            $stmt = db()->prepare(
                'SELECT b.id, b.title, b.description, b.owner_id, b.created_at
                 FROM boards b
                 INNER JOIN board_members bm ON bm.board_id = b.id
                 WHERE bm.user_id = ?
                 ORDER BY b.id DESC'
            );
            $stmt->execute([$user['id']]);
        }

        json_out($stmt->fetchAll());

    case 'POST':
        require_role('owner');

        $data = json_in();
        $title = trim((string)($data['title'] ?? ''));
        $description = trim((string)($data['description'] ?? ''));

        if ($title === '' || mb_strlen($title) > 150) {
            json_out(['error' => 'Board title is required (max 150 characters)'], 422);
        }

        $stmt = db()->prepare(
            'INSERT INTO boards (title, description, owner_id)
             VALUES (?, ?, ?)'
        );
        $stmt->execute([$title, $description, $user['id']]);

        json_out([
            'message' => 'Board created successfully',
            'id' => (int)db()->lastInsertId()
        ], 201);

    case 'PUT':
        require_role('owner');

        $id = (int)($_GET['id'] ?? 0);
        $data = json_in();
        $title = trim((string)($data['title'] ?? ''));
        $description = trim((string)($data['description'] ?? ''));

        if ($id <= 0) {
            json_out(['error' => 'A valid board ID is required'], 400);
        }

        if ($title === '' || mb_strlen($title) > 150) {
            json_out(['error' => 'Board title is required (max 150 characters)'], 422);
        }

        $stmt = db()->prepare(
            'UPDATE boards
             SET title = ?, description = ?
             WHERE id = ? AND owner_id = ?'
        );
        $stmt->execute([$title, $description, $id, $user['id']]);

        if ($stmt->rowCount() === 0) {
            $check = db()->prepare('SELECT id FROM boards WHERE id = ? AND owner_id = ?');
            $check->execute([$id, $user['id']]);

            if (!$check->fetch()) {
                json_out(['error' => 'Board not found or you are not its owner'], 404);
            }
        }

        json_out(['message' => 'Board updated successfully']);

    case 'DELETE':
        require_role('owner');

        $id = (int)($_GET['id'] ?? 0);

        if ($id <= 0) {
            json_out(['error' => 'A valid board ID is required'], 400);
        }

        $stmt = db()->prepare(
            'DELETE FROM boards WHERE id = ? AND owner_id = ?'
        );
        $stmt->execute([$id, $user['id']]);

        if ($stmt->rowCount() === 0) {
            json_out(['error' => 'Board not found or you are not its owner'], 404);
        }

        json_out(['message' => 'Board deleted successfully']);

    default:
        json_out(['error' => 'Method not allowed'], 405);
}

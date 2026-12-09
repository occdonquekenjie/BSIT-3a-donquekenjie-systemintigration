
<?php
require_once __DIR__ . '/db.php';

function start_auth_session(): void
{
    if (session_status() === PHP_SESSION_NONE) {
        session_start();
    }
}

function current_user(): ?array
{
    start_auth_session();

    return $_SESSION['user'] ?? null;
}

function require_login(): array
{
    $user = current_user();

    if (!$user) {
        json_out(['error' => 'Please log in first'], 401);
    }

    return $user;
}

function require_role(string $role): array
{
    $user = require_login();

    if ($user['role'] !== $role) {
        json_out(['error' => 'You are not allowed to perform this action'], 403);
    }

    return $user;
}

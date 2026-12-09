
<?php
require_once __DIR__ . '/_auth.php';

// Only allow POST requests.
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_out(['error' => 'Method not allowed'], 405);
}

// Get the submitted login information.
$data = json_in();

$email = trim((string)($data['email'] ?? ''));
$password = (string)($data['password'] ?? '');

// Check required fields.
if ($email === '' || $password === '') {
    json_out(['error' => 'Email and password are required'], 422);
}

// Find the user by email.
$stmt = db()->prepare(
    'SELECT id, full_name, email, password_hash, role
     FROM users
     WHERE email = ?
     LIMIT 1'
);

$stmt->execute([$email]);
$user = $stmt->fetch();

// Verify the password.
if (!$user || !password_verify($password, $user['password_hash'])) {
    json_out(['error' => 'Invalid email or password'], 401);
}

// Start the session and regenerate its ID after login.
start_auth_session();
session_regenerate_id(true);

$_SESSION['user'] = [
    'id' => (int)$user['id'],
    'full_name' => $user['full_name'],
    'email' => $user['email'],
    'role' => $user['role']
];

// Return the user information.
json_out([
    'message' => 'Login successful',
    'user' => $_SESSION['user']
]);

<?php
/**
 * check_email.php
 * PART A.5 / PART B – AJAX Email Availability Check
 *
 * Called by validate.js via fetch()
 * Returns JSON: { "available": true/false }
 *
 * Security:
 *  - Uses PDO Prepared Statement (SQL Injection proof)
 *  - Validates email format server-side before querying
 *  - Returns only a boolean; no user data leaked
 */

declare(strict_types=1);
header('Content-Type: application/json');
header('X-Content-Type-Options: nosniff');

// ─── DB Config (must match register.php) ─────────────────────────
define('DB_HOST', 'localhost');
define('DB_NAME', 'pafiast_internship');
define('DB_USER', 'root');
define('DB_PASS', '');

$email = trim($_GET['email'] ?? '');

// Validate format first
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    echo json_encode(['available' => false, 'error' => 'Invalid email']);
    exit;
}

try {
    $pdo = new PDO(
        "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=utf8mb4",
        DB_USER,
        DB_PASS,
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_EMULATE_PREPARES => false]
    );

    // Prepared statement – no raw interpolation
    $stmt = $pdo->prepare("SELECT COUNT(*) FROM internship_registrations WHERE email = ?");
    $stmt->execute([$email]);
    $count = (int) $stmt->fetchColumn();

    echo json_encode(['available' => ($count === 0)]);

} catch (PDOException $e) {
    // Don't expose DB errors
    http_response_code(500);
    echo json_encode(['available' => true]); // Fail open so UI doesn't block
}

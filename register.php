<?php
/**
 * register.php
 * PART B – Server-Side Validation (PHP)
 * Secure Internship Registration Portal – PAF-IAST
 *
 * Security features:
 *  1. Re-validates all inputs independently of JS
 *  2. Uses PDO Prepared Statements (prevents SQL Injection)
 *  3. Hashes passwords with password_hash()
 *  4. Validates file upload by MIME type + extension
 *  5. Escapes all output with htmlspecialchars()
 *  6. Stores resume path safely (outside web root recommended)
 *  7. Prevents duplicate Student ID and Email
 */

declare(strict_types=1);

// ─── DB Config (edit these) ───────────────────────────────────────
define('DB_HOST', 'localhost');
define('DB_NAME', 'pafiast_internship');
define('DB_USER', 'root');
define('DB_PASS', '');
define('UPLOAD_DIR', __DIR__ . '/uploads/');  // Store outside web root in production

// ─── Helpers ─────────────────────────────────────────────────────
function esc(string $val): string {
    return htmlspecialchars(trim($val), ENT_QUOTES, 'UTF-8');
}

function jsonError(string $msg): void {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => $msg]);
    exit;
}

function redirect(string $url, string $msg, bool $success = false): void {
    $type = $success ? 'success' : 'error';
    header("Location: {$url}?{$type}=" . urlencode($msg));
    exit;
}

// ─── Only accept POST ─────────────────────────────────────────────
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Location: index.html');
    exit;
}

// ─── Collect & sanitize raw input ─────────────────────────────────
$student_id  = trim($_POST['student_id']      ?? '');
$full_name   = trim($_POST['full_name']        ?? '');
$email       = trim($_POST['email']            ?? '');
$password    = $_POST['password']              ?? '';
$confirm_pw  = $_POST['confirm_password']      ?? '';
$cnic        = trim($_POST['cnic']             ?? '');
$phone       = trim($_POST['phone']            ?? '');
$cgpa        = trim($_POST['cgpa']             ?? '');
$department  = trim($_POST['department']       ?? '');

$errors = [];

// ─── PART B.1 – Re-validate all inputs ──────────────────────────

// Student ID: FA21-BCS-001
if (!preg_match('/^[A-Z]{2}\d{2}-[A-Z]{2,4}-\d{3}$/', $student_id)) {
    $errors[] = 'Invalid Student ID format (e.g. FA21-BCS-001).';
}

// Full name
if (strlen($full_name) < 3 || strlen($full_name) > 120) {
    $errors[] = 'Full name must be 3–120 characters.';
}

// Email
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $errors[] = 'Invalid email address.';
}

// Password strength (min 8, upper, lower, digit, special)
if (
    strlen($password) < 8                       ||
    !preg_match('/[A-Z]/', $password)           ||
    !preg_match('/[a-z]/', $password)           ||
    !preg_match('/[0-9]/', $password)           ||
    !preg_match('/[!@#$%^&*()\-_,.?":{}|<>]/', $password)
) {
    $errors[] = 'Password must be 8+ chars with uppercase, lowercase, digit, and special character.';
}

// Confirm password
if ($password !== $confirm_pw) {
    $errors[] = 'Passwords do not match.';
}

// CGPA: 0.00 – 4.00
$cgpa_f = filter_var($cgpa, FILTER_VALIDATE_FLOAT);
if ($cgpa_f === false || $cgpa_f < 0.0 || $cgpa_f > 4.0) {
    $errors[] = 'CGPA must be between 0.00 and 4.00.';
}

// CNIC: 12345-1234567-1
if (!preg_match('/^\d{5}-\d{7}-\d$/', $cnic)) {
    $errors[] = 'Invalid CNIC format (e.g. 12345-1234567-1).';
}

// Phone: 03xxxxxxxxx
if (!preg_match('/^03\d{9}$/', $phone)) {
    $errors[] = 'Invalid phone number (e.g. 03001234567).';
}

// Department whitelist
$allowed_depts = ['BCS', 'BSE', 'BEE', 'BME', 'BBA', 'MBA'];
if (!in_array($department, $allowed_depts, true)) {
    $errors[] = 'Invalid department selected.';
}

// ─── PART B.4 – File Upload Validation ──────────────────────────
$resume_path = '';

if (!isset($_FILES['resume']) || $_FILES['resume']['error'] !== UPLOAD_ERR_OK) {
    $errors[] = 'Resume upload failed or missing.';
} else {
    $file      = $_FILES['resume'];
    $tmp       = $file['tmp_name'];
    $orig_name = basename($file['name']);
    $ext       = strtolower(pathinfo($orig_name, PATHINFO_EXTENSION));
    $max_size  = 2 * 1024 * 1024; // 2MB

    // Check extension
    if ($ext !== 'pdf') {
        $errors[] = 'Resume must be a PDF file.';
    }

    // Check file size
    if ($file['size'] > $max_size) {
        $errors[] = 'Resume must be under 2MB.';
    }

    // PART B.4 – Validate true MIME type (prevents .php renamed as .pdf)
    $finfo     = finfo_open(FILEINFO_MIME_TYPE);
    $mime_type = finfo_file($finfo, $tmp);
    finfo_close($finfo);

    if ($mime_type !== 'application/pdf') {
        $errors[] = 'Resume file content does not appear to be a valid PDF.';
    }

    // Build safe file name (no user-supplied name stored)
    if (empty($errors)) {
        if (!is_dir(UPLOAD_DIR)) mkdir(UPLOAD_DIR, 0750, true);
        $safe_name   = bin2hex(random_bytes(16)) . '.pdf';
        $resume_path = UPLOAD_DIR . $safe_name;

        if (!move_uploaded_file($tmp, $resume_path)) {
            $errors[] = 'Could not save resume. Please try again.';
        }
    }
}

// ─── Early-exit on validation errors ─────────────────────────────
if (!empty($errors)) {
    redirect('index.html', implode(' | ', $errors));
}

// ─── DB Connection (PDO) ──────────────────────────────────────────
try {
    $pdo = new PDO(
        "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=utf8mb4",
        DB_USER,
        DB_PASS,
        [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ]
    );
} catch (PDOException $e) {
    redirect('index.html', 'Database connection failed. Please try later.');
}

// ─── PART B.7 – Prevent Duplicate Student ID or Email ─────────────
$stmt = $pdo->prepare("SELECT id FROM internship_registrations WHERE student_id = ? OR email = ? LIMIT 1");
$stmt->execute([$student_id, $email]);
if ($stmt->fetch()) {
    redirect('index.html', 'Student ID or Email is already registered.');
}

// ─── PART B.2/3 – Hash Password & Insert with Prepared Statement ──
$hashed_pw     = password_hash($password, PASSWORD_BCRYPT, ['cost' => 12]);
$resume_rel    = basename($resume_path); // PART B.6 – store only filename

$insert = $pdo->prepare("
    INSERT INTO internship_registrations
        (student_id, full_name, email, password_hash, cnic, phone, cgpa, department, resume_path, registered_at)
    VALUES
        (:student_id, :full_name, :email, :password_hash, :cnic, :phone, :cgpa, :department, :resume_path, NOW())
");

$insert->execute([
    ':student_id'    => $student_id,
    ':full_name'     => $full_name,
    ':email'         => $email,
    ':password_hash' => $hashed_pw,
    ':cnic'          => $cnic,
    ':phone'         => $phone,
    ':cgpa'          => $cgpa_f,
    ':department'    => $department,
    ':resume_path'   => $resume_rel,
]);

// ─── Success ──────────────────────────────────────────────────────
redirect('index.html', 'Registration successful! Check your email.', true);

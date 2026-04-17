-- ============================================================
-- PART C – Database Design (MySQL)
-- PAF-IAST Internship Registration Portal
-- ============================================================
-- Features:
--   • Primary Key (AUTO_INCREMENT)
--   • UNIQUE constraints (student_id, email, cnic)
--   • Proper data types (VARCHAR, DECIMAL, ENUM, TIMESTAMP)
--   • CHECK constraints (cgpa range)
--   • File path storage (resume_path)
-- ============================================================

-- Create and select database
CREATE DATABASE IF NOT EXISTS pafiast_internship
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE pafiast_internship;

-- Drop if re-running
DROP TABLE IF EXISTS internship_registrations;

-- ─── Main Registrations Table ─────────────────────────────────────
CREATE TABLE internship_registrations (

    -- PRIMARY KEY
    id              INT UNSIGNED        NOT NULL AUTO_INCREMENT,

    -- Identity fields
    student_id      VARCHAR(20)         NOT NULL COMMENT 'Format: FA21-BCS-001',
    full_name       VARCHAR(120)        NOT NULL,

    -- UNIQUE constraints (prevent duplicate registration)
    email           VARCHAR(191)        NOT NULL,
    cnic            VARCHAR(15)         NOT NULL COMMENT 'Format: 12345-1234567-1',

    -- Secure password (hashed)
    password_hash   VARCHAR(255)        NOT NULL COMMENT 'bcrypt hash, never plaintext',

    -- Contact
    phone           VARCHAR(11)         NOT NULL COMMENT 'Format: 03xxxxxxxxx',

    -- Academic
    cgpa            DECIMAL(4,2)        NOT NULL,
    department      ENUM(
                        'BCS','BSE','BEE','BME','BBA','MBA'
                    )                   NOT NULL,

    -- File path (resume stored securely, only filename saved)
    resume_path     VARCHAR(255)        NOT NULL DEFAULT '' COMMENT 'Randomised filename on disk',

    -- Metadata
    registered_at   TIMESTAMP           NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP           NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    -- ── Constraints ──────────────────────────────────────────────

    PRIMARY KEY (id),

    -- UNIQUE constraints to prevent duplicate registrations (Part B.7)
    UNIQUE KEY uq_student_id (student_id),
    UNIQUE KEY uq_email      (email),
    UNIQUE KEY uq_cnic       (cnic),

    -- CHECK constraints (CGPA range)
    CONSTRAINT chk_cgpa
        CHECK (cgpa >= 0.00 AND cgpa <= 4.00),

    -- CHECK: student_id format validation at DB level
    CONSTRAINT chk_student_id_format
        CHECK (student_id REGEXP '^[A-Z]{2}[0-9]{2}-[A-Z]{2,4}-[0-9]{3}$'),

    -- CHECK: phone format
    CONSTRAINT chk_phone_format
        CHECK (phone REGEXP '^03[0-9]{9}$'),

    -- CHECK: CNIC format
    CONSTRAINT chk_cnic_format
        CHECK (cnic REGEXP '^[0-9]{5}-[0-9]{7}-[0-9]$')

) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci
  COMMENT='PAF-IAST Internship Registration — multi-level validated entries';


-- ─── Index for faster email lookups (AJAX check) ──────────────────
CREATE INDEX idx_email ON internship_registrations (email);


-- ─── Audit / Security Log Table ───────────────────────────────────
CREATE TABLE IF NOT EXISTS registration_audit_log (
    log_id      INT UNSIGNED    NOT NULL AUTO_INCREMENT,
    action      VARCHAR(50)     NOT NULL,       -- 'INSERT', 'DUPLICATE_ATTEMPT', etc.
    student_id  VARCHAR(20)     NULL,
    email       VARCHAR(191)    NULL,
    ip_address  VARCHAR(45)     NULL,           -- IPv6-safe
    user_agent  VARCHAR(500)    NULL,
    logged_at   TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (log_id)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci
  COMMENT='Audit trail for all registration attempts';


-- ─── Sample verification query ────────────────────────────────────
-- SELECT * FROM internship_registrations ORDER BY registered_at DESC;

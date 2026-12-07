-- Ejecutar sobre el esquema existente de ALUNA. MySQL 8.0+ / MariaDB 10.4+.
ALTER TABLE users
 ADD COLUMN first_name VARCHAR(60) NOT NULL DEFAULT '',
 ADD COLUMN last_name VARCHAR(59) NOT NULL DEFAULT '',
 ADD COLUMN email_verified_at DATETIME NULL,
 ADD COLUMN terms_accepted_at DATETIME NULL,
 ADD COLUMN terms_version VARCHAR(32) NULL,
 ADD COLUMN onboarding ENUM('legacy','email','invited') NOT NULL DEFAULT 'legacy',
 ADD COLUMN professional_approved_at DATETIME NULL,
 ADD COLUMN verification_token_hash CHAR(64) NULL UNIQUE,
 ADD COLUMN verification_token_expires_at DATETIME NULL;

CREATE TABLE IF NOT EXISTS email_verifications (
 id CHAR(36) PRIMARY KEY,
 user_id CHAR(36) NOT NULL,
 email VARCHAR(190) NOT NULL,
 code_hash CHAR(64) NOT NULL,
 expires_at DATETIME(3) NOT NULL,
 attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
 sent_at DATETIME NULL,
 consumed_at DATETIME NULL,
 created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
 CHECK (attempts <= 5),
 INDEX verification_user_time (user_id, created_at, id),
 INDEX verification_email_time (email, created_at),
 FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB;

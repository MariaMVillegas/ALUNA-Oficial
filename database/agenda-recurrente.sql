-- Aplicar una sola vez, con el servicio de reservas en pausa.
-- Se conserva el vínculo de las citas históricas a su slot original.
ALTER TABLE slots
  ADD COLUMN recurring TINYINT NOT NULL DEFAULT 0,
  ADD COLUMN listed TINYINT NULL DEFAULT 1,
  ADD UNIQUE KEY uq_slot_listed (professional_id, starts_at, listed),
  DROP INDEX professional_id;

CREATE TABLE professional_schedules (
  professional_id CHAR(36) NOT NULL PRIMARY KEY,
  settings LONGTEXT NOT NULL,
  revision INT UNSIGNED NOT NULL DEFAULT 1,
  generated_day DATE NULL,
  CONSTRAINT schedule_owner FOREIGN KEY (professional_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

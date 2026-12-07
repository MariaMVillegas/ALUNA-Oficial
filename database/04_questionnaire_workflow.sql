-- Run once against the existing ALUNA schema after taking a backup.
-- Run during a maintenance window. MySQL DDL commits implicitly.
CREATE TABLE questionnaire_versions (
  id CHAR(36) PRIMARY KEY,
  family_id CHAR(36) NOT NULL,
  version INT UNSIGNED NOT NULL,
  title VARCHAR(180) NOT NULL,
  description VARCHAR(500) NOT NULL,
  category VARCHAR(80) NOT NULL,
  questions JSON NOT NULL,
  state ENUM('draft','validated','published','inactive') NOT NULL DEFAULT 'draft',
  validated_by CHAR(36) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(family_id,version),
  FOREIGN KEY(validated_by) REFERENCES users(id)
);
ALTER TABLE questionnaires
  ADD COLUMN version_id CHAR(36) NULL,
  ADD COLUMN state ENUM('draft','submitted') NOT NULL DEFAULT 'submitted',
  ADD COLUMN submitted_at DATETIME NULL,
  ADD COLUMN revision INT UNSIGNED NOT NULL DEFAULT 0,
  ADD INDEX questionnaire_owner (user_id,state,version_id),
  ADD FOREIGN KEY (version_id) REFERENCES questionnaire_versions(id);
CREATE TABLE questionnaire_assignments (
  id CHAR(36) PRIMARY KEY,
  student_id CHAR(36) NOT NULL,
  professional_id CHAR(36) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ended_at DATETIME NULL,
  active_student_id CHAR(36) GENERATED ALWAYS AS (IF(ended_at IS NULL,student_id,NULL)) STORED,
  UNIQUE(active_student_id),
  INDEX(professional_id,ended_at),
  FOREIGN KEY(student_id) REFERENCES users(id),
  FOREIGN KEY(professional_id) REFERENCES users(id)
);
CREATE TABLE questionnaire_consents (
  id CHAR(36) PRIMARY KEY,
  submission_id CHAR(36) NOT NULL,
  assignment_id CHAR(36) NOT NULL,
  policy_version VARCHAR(40) NOT NULL,
  granted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  revoked_at DATETIME NULL,
  active_assignment_id CHAR(36) GENERATED ALWAYS AS (IF(revoked_at IS NULL,assignment_id,NULL)) STORED,
  UNIQUE(submission_id,active_assignment_id),
  FOREIGN KEY(submission_id) REFERENCES questionnaires(id),
  FOREIGN KEY(assignment_id) REFERENCES questionnaire_assignments(id)
);
CREATE TABLE questionnaire_reviews (
  id CHAR(36) PRIMARY KEY,
  consent_id CHAR(36) NOT NULL UNIQUE,
  state ENUM('in_review','reviewed') NOT NULL DEFAULT 'in_review',
  observation TEXT NOT NULL,
  recommendation TEXT NOT NULL,
  activity VARCHAR(100) NOT NULL DEFAULT '',
  suggest_appointment BOOLEAN NOT NULL DEFAULT FALSE,
  shared_at DATETIME NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY(consent_id) REFERENCES questionnaire_consents(id)
);
-- Existing non-diagnostic instrument. Historical submissions keep their IDs,
-- timestamps and answers. A NULL version identifies the original instrument.
INSERT INTO questionnaire_versions(id,family_id,version,title,description,category,questions,state)
VALUES ('00000000-0000-4000-8000-000000000018','00000000-0000-4000-8000-000000000018',1,
 'Cuestionario de bienestar','Reflexiona sobre tu bienestar emocional. Este cuestionario no genera un diagnóstico.',
 'Bienestar emocional','[{"text":"En las últimas dos semanas, ¿con qué frecuencia te has sentido sin ánimo?","options":["Nunca","Algunas veces","Frecuentemente","Siempre"]},{"text":"¿Con qué frecuencia te cuesta controlar la preocupación?","options":["Nunca","Algunas veces","Frecuentemente","Siempre"]},{"text":"¿Has tenido dificultad para concentrarte en tus actividades académicas?","options":["Nunca","Algunas veces","Frecuentemente","Siempre"]},{"text":"¿Sientes que cuentas con alguien cuando necesitas hablar?","options":["Nunca","Algunas veces","Frecuentemente","Siempre"]},{"text":"¿Tu descanso ha sido reparador durante la última semana?","options":["Nunca","Algunas veces","Frecuentemente","Siempre"]},{"text":"¿Has podido disfrutar de las actividades que normalmente te agradan?","options":["Nunca","Algunas veces","Frecuentemente","Siempre"]},{"text":"¿Te has sentido con energía suficiente para tus actividades cotidianas?","options":["Nunca","Algunas veces","Frecuentemente","Siempre"]},{"text":"¿Sientes que puedes pedir ayuda cuando la necesitas?","options":["Nunca","Algunas veces","Frecuentemente","Siempre"]}]','published');

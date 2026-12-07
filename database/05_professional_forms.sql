-- Apply after 04_questionnaire_workflow.sql. Existing consent stays individual.
ALTER TABLE questionnaire_versions
  ADD COLUMN created_by CHAR(36) NULL,
  ADD COLUMN audience ENUM('individual','all') NULL,
  ADD COLUMN target_student_id CHAR(36) NULL,
  ADD COLUMN deadline DATETIME NULL,
  ADD INDEX questionnaire_creator (created_by,state),
  ADD FOREIGN KEY (created_by) REFERENCES users(id),
  ADD FOREIGN KEY (target_student_id) REFERENCES users(id);

CREATE TABLE questionnaire_recipients (
  id CHAR(36) PRIMARY KEY,
  version_id CHAR(36) NOT NULL,
  student_id CHAR(36) NOT NULL,
  assigned_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(version_id,student_id),
  INDEX(student_id),
  FOREIGN KEY (version_id) REFERENCES questionnaire_versions(id),
  FOREIGN KEY (student_id) REFERENCES users(id)
) ENGINE=InnoDB;

ALTER TABLE questionnaires
  ADD COLUMN recipient_id CHAR(36) NULL,
  ADD UNIQUE (recipient_id),
  ADD FOREIGN KEY (recipient_id) REFERENCES questionnaire_recipients(id);

ALTER TABLE questionnaire_consents
  MODIFY COLUMN assignment_id CHAR(36) NULL,
  ADD COLUMN scope ENUM('assignment','team','creator') NOT NULL DEFAULT 'assignment',
  ADD COLUMN active_scope VARCHAR(12) GENERATED ALWAYS AS
    (IF(revoked_at IS NULL AND scope <> 'assignment',scope,NULL)) STORED,
  ADD UNIQUE (submission_id,active_scope);

ALTER TABLE questionnaire_reviews
  ADD COLUMN reviewer_id CHAR(36) NULL,
  ADD FOREIGN KEY (reviewer_id) REFERENCES users(id);

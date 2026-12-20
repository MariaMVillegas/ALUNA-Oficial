import { repo } from "./repository.js";

export const versions = {
  list: (published) => repo.query(
    "SELECT id,family_id,version,title,description,category,questions,state FROM questionnaire_versions WHERE created_by IS NULL AND (?=0 OR state='published') ORDER BY title,version DESC",
    [Number(published)],
  ),
  get: async (id, db) => (await repo.query("SELECT * FROM questionnaire_versions WHERE id=? FOR UPDATE", [id], db))[0],
  family: (id, db) => repo.query("SELECT id,version,state FROM questionnaire_versions WHERE family_id=? ORDER BY version FOR UPDATE", [id], db),
};

export const initialVersion = "00000000-0000-4000-8000-000000000018";
export const submissions = {
  // Both submission routes hold the user lock before checking this history.
  completed: async (user, version, db) => (await repo.query(
    `SELECT id FROM questionnaires WHERE user_id=? AND state='submitted' AND recipient_id IS NULL
       AND (version_id=? OR (version_id IS NULL AND ?=?))
       ORDER BY COALESCE(submitted_at,created_at) DESC LIMIT 1`,
    [user, version, version, initialVersion], db,
  ))[0],
  own: (id) => repo.query(
    `SELECT q.id,q.version_id,q.state,q.answers,q.created_at,q.submitted_at,q.revision,q.recipient_id,
            v.title,v.category,v.questions,v.created_by,p.name AS creator_name,v.deadline
       FROM questionnaires q LEFT JOIN questionnaire_versions v ON v.id=q.version_id LEFT JOIN users p ON p.id=v.created_by
      WHERE q.user_id=? ORDER BY COALESCE(q.submitted_at,q.created_at) DESC`, [id],
  ),
  lock: async (id, user, db) => (await repo.query(
    "SELECT * FROM questionnaires WHERE id=? AND user_id=? FOR UPDATE", [id,user], db,
  ))[0],
  draft: async (user, version, db) => (await repo.query(
    "SELECT id FROM questionnaires WHERE user_id=? AND version_id=? AND state='draft' LIMIT 1", [user,version], db,
  ))[0],
  statistics: async () => (await repo.query(
    "SELECT COUNT(*) submissions, COUNT(DISTINCT user_id) participants FROM questionnaires WHERE state='submitted'",
  ))[0],
};

export const assignments = {
  lockUser: (id, db) => repo.query("SELECT id,role FROM users WHERE id=? AND active=1 AND deleted_at IS NULL FOR UPDATE", [id], db),
  active: async (student, db) => (await repo.query(
    `SELECT a.id,a.professional_id,u.name FROM questionnaire_assignments a JOIN users u ON u.id=a.professional_id
      WHERE a.active_student_id=? AND u.active=1 AND u.deleted_at IS NULL` + (db ? " FOR UPDATE" : ""), [student], db,
  ))[0],
  people: () => repo.query(
    "SELECT id,name,role FROM users WHERE role='professional' AND active=1 AND deleted_at IS NULL ORDER BY name LIMIT 100",
  ),
  forStudent: async (student) => (await repo.query(
    "SELECT professional_id FROM questionnaire_assignments WHERE active_student_id=?",
    [student],
  ))[0] ?? null,
};

export const access = {
  active: async (submission, assignment, db) => (await repo.query(
    "SELECT id FROM questionnaire_consents WHERE submission_id=? AND active_assignment_id=? FOR UPDATE",
    [submission,assignment], db,
  ))[0],
  forStudent: (student) => repo.query(
    `SELECT c.id,c.submission_id,c.assignment_id,c.scope,c.granted_at,c.revoked_at,a.ended_at,u.name
     FROM questionnaire_consents c JOIN questionnaires q ON q.id=c.submission_id
     LEFT JOIN questionnaire_assignments a ON c.assignment_id=a.id
     LEFT JOIN questionnaire_versions v ON v.id=q.version_id
     LEFT JOIN users u ON u.id=COALESCE(a.professional_id,v.created_by)
     WHERE q.user_id=? ORDER BY c.granted_at DESC`, [student],
  ),
  owned: async (consent, student, db) => (await repo.query(
    `SELECT c.id,c.revoked_at FROM questionnaire_consents c JOIN questionnaires q ON q.id=c.submission_id
     WHERE c.id=? AND q.user_id=? FOR UPDATE`, [consent,student], db,
  ))[0],
  queueCount: async (professional, status, pattern) => (await repo.query(
    `SELECT COUNT(*) AS total FROM questionnaire_consents c
      JOIN questionnaire_assignments a ON c.assignment_id=a.id
      JOIN questionnaires q ON q.id=c.submission_id JOIN users u ON u.id=q.user_id
      LEFT JOIN questionnaire_versions v ON v.id=q.version_id
      LEFT JOIN questionnaire_reviews r ON r.consent_id=c.id
     WHERE a.professional_id=? AND a.student_id=q.user_id AND a.ended_at IS NULL
       AND c.revoked_at IS NULL AND q.state='submitted'
       AND (?='' OR COALESCE(r.state,'pending')=?)
       AND (?='' OR u.name LIKE ? ESCAPE '!' OR v.title LIKE ? ESCAPE '!')`,
    [professional, status, status, pattern, pattern, pattern],
  ))[0],
  queue: (professional, status, pattern, limit, offset) => repo.query(
    `SELECT c.id AS consent_id,q.id,q.submitted_at,q.created_at,u.name,v.title,COALESCE(r.state,'pending') AS review_state
       FROM questionnaire_consents c JOIN questionnaire_assignments a ON c.assignment_id=a.id
       JOIN questionnaires q ON q.id=c.submission_id JOIN users u ON u.id=q.user_id
       LEFT JOIN questionnaire_versions v ON v.id=q.version_id LEFT JOIN questionnaire_reviews r ON r.consent_id=c.id
      WHERE a.professional_id=? AND a.student_id=q.user_id AND a.ended_at IS NULL AND c.revoked_at IS NULL AND q.state='submitted'
        AND (?='' OR COALESCE(r.state,'pending')=?)
        AND (?='' OR u.name LIKE ? ESCAPE '!' OR v.title LIKE ? ESCAPE '!')
      ORDER BY COALESCE(q.submitted_at,q.created_at) DESC LIMIT ? OFFSET ?`,
    [professional, status, status, pattern, pattern, pattern, limit, offset],
  ),
  reviewable: async (id, professional, db) => (await repo.query(
    `SELECT c.id AS consent_id,c.scope,q.id,q.user_id,q.version_id,q.answers,q.created_at,q.submitted_at,v.title,v.questions,
            r.id AS review_id,r.reviewer_id,r.state AS review_state,r.observation,r.recommendation,r.activity,r.suggest_appointment,r.shared_at
     FROM questionnaire_consents c LEFT JOIN questionnaire_assignments a ON c.assignment_id=a.id
     JOIN questionnaires q ON q.id=c.submission_id
     LEFT JOIN questionnaire_versions v ON v.id=q.version_id LEFT JOIN questionnaire_reviews r ON r.consent_id=c.id
     LEFT JOIN questionnaire_recipients t ON t.id=q.recipient_id AND t.version_id=v.id AND t.student_id=q.user_id
     WHERE c.id=? AND c.revoked_at IS NULL AND q.state='submitted' AND (
       (c.scope='assignment' AND a.professional_id=? AND a.student_id=q.user_id AND a.ended_at IS NULL AND v.created_by IS NULL)
       OR (c.scope='team' AND v.created_by IS NULL)
       OR (c.scope='creator' AND v.created_by=? AND t.id IS NOT NULL)
     ) FOR UPDATE`, [id, professional, professional], db,
  ))[0],
  shared: (student) => repo.query(
    `SELECT r.id,c.submission_id AS id_subm,r.recommendation,r.activity,r.suggest_appointment,r.shared_at
     FROM questionnaire_reviews r JOIN questionnaire_consents c ON c.id=r.consent_id
     JOIN questionnaires q ON q.id=c.submission_id WHERE q.user_id=? AND r.shared_at IS NOT NULL`, [student],
  ),
};

export const forms = {
  owned: (professional) => repo.query(`SELECT v.*,u.name AS target_name,
    (SELECT COUNT(*) FROM questionnaire_recipients t WHERE t.version_id=v.id) AS assigned_count,
    (SELECT COUNT(*) FROM questionnaire_recipients t JOIN questionnaires q ON q.recipient_id=t.id
       WHERE t.version_id=v.id AND q.state='submitted') AS responded_count
    FROM questionnaire_versions v LEFT JOIN users u ON u.id=v.target_student_id WHERE v.created_by=? ORDER BY v.created_at DESC`, [professional]),
  detail: async (id, professional) => (await repo.query(
    "SELECT * FROM questionnaire_versions WHERE id=? AND created_by=?", [id,professional],
  ))[0],
  students: ({ pattern, selectedId }) => repo.query(
    `SELECT id,name,career FROM users
      WHERE role='student' AND active=1 AND deleted_at IS NULL
        AND (?='' OR name LIKE ? ESCAPE '!' OR career LIKE ? ESCAPE '!' OR id=?)
      ORDER BY CASE WHEN id=? THEN 0 ELSE 1 END,name LIMIT 25`,
    [pattern, pattern, pattern, selectedId ?? "", selectedId ?? ""],
  ),
  assigned: (student) => repo.query(`SELECT t.id AS recipient_id,v.id,v.title,v.description,v.state,v.deadline,u.name AS creator_name,
    t.assigned_at,q.id AS submission_id,COALESCE(q.state,'pending') AS response_state
    FROM questionnaire_recipients t JOIN questionnaire_versions v ON v.id=t.version_id JOIN users u ON u.id=v.created_by
    LEFT JOIN questionnaires q ON q.recipient_id=t.id WHERE t.student_id=? ORDER BY t.assigned_at DESC`, [student]),
  recipient: async (version, student, db) => (await repo.query(
    "SELECT id FROM questionnaire_recipients WHERE version_id=? AND student_id=? FOR UPDATE", [version,student], db,
  ))[0],
  recipientsCount: async (version, professional, pattern, status) => (await repo.query(
    `SELECT COUNT(*) AS total FROM questionnaire_recipients t JOIN questionnaire_versions v ON v.id=t.version_id
      JOIN users u ON u.id=t.student_id LEFT JOIN questionnaires q ON q.recipient_id=t.id
     WHERE v.id=? AND v.created_by=?
       AND (?='' OR u.name LIKE ? ESCAPE '!' OR u.career LIKE ? ESCAPE '!')
       AND (?='' OR COALESCE(q.state,'pending')=?)`,
    [version, professional, pattern, pattern, pattern, status, status],
  ))[0],
  recipients: (version, professional, pattern, status, limit, offset) => repo.query(`SELECT u.name,u.career,t.assigned_at,q.submitted_at,
    COALESCE(q.state,'pending') AS response_state,c.id AS consent_id
    FROM questionnaire_recipients t JOIN questionnaire_versions v ON v.id=t.version_id
    JOIN users u ON u.id=t.student_id LEFT JOIN questionnaires q ON q.recipient_id=t.id
    LEFT JOIN questionnaire_consents c ON c.submission_id=q.id AND c.active_scope='creator' AND q.state='submitted'
    WHERE v.id=? AND v.created_by=?
      AND (?='' OR u.name LIKE ? ESCAPE '!' OR u.career LIKE ? ESCAPE '!')
      AND (?='' OR COALESCE(q.state,'pending')=?)
    ORDER BY u.name,t.id LIMIT ? OFFSET ?`,
    [version,professional,pattern,pattern,pattern,status,status,limit,offset]),
  teamCount: async (status, pattern) => (await repo.query(
    `SELECT COUNT(*) AS total FROM questionnaire_consents c
      JOIN questionnaires q ON q.id=c.submission_id JOIN users u ON u.id=q.user_id
      LEFT JOIN questionnaire_versions v ON v.id=q.version_id LEFT JOIN questionnaire_reviews r ON r.consent_id=c.id
     WHERE c.active_scope='team' AND v.created_by IS NULL AND q.state='submitted'
       AND (?='' OR COALESCE(r.state,'pending')=?)
       AND (?='' OR u.name LIKE ? ESCAPE '!' OR u.career LIKE ? ESCAPE '!' OR v.title LIKE ? ESCAPE '!')`,
    [status, status, pattern, pattern, pattern, pattern],
  ))[0],
  team: (status, pattern, limit, offset) => repo.query(`SELECT c.id AS consent_id,q.id,q.submitted_at,q.created_at,u.name,u.career,v.title,
    COALESCE(r.state,'pending') AS review_state
    FROM questionnaire_consents c JOIN questionnaires q ON q.id=c.submission_id JOIN users u ON u.id=q.user_id
    LEFT JOIN questionnaire_versions v ON v.id=q.version_id LEFT JOIN questionnaire_reviews r ON r.consent_id=c.id
    WHERE c.active_scope='team' AND v.created_by IS NULL AND q.state='submitted'
      AND (?='' OR COALESCE(r.state,'pending')=?)
      AND (?='' OR u.name LIKE ? ESCAPE '!' OR u.career LIKE ? ESCAPE '!' OR v.title LIKE ? ESCAPE '!')
    ORDER BY COALESCE(q.submitted_at,q.created_at) DESC LIMIT ? OFFSET ?`,
    [status, status, pattern, pattern, pattern, pattern, limit, offset]),
};

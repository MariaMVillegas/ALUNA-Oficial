// SQL parametrizado. Catálogo interno; no acepta identificadores del cliente.
const approvedProfessional = `((u.email_verified_at IS NOT NULL AND u.professional_approved_at IS NOT NULL)
 OR (? = 1 AND u.onboarding='legacy' AND u.email IN ('profesional1@aluna.test','profesional2@aluna.test')))`;
const slotList = (scheduled) => `SELECT s.id,s.professional_id,s.starts_at,s.ends_at,s.modality,u.name AS professional_name FROM slots s
     JOIN users u ON u.id=s.professional_id
     WHERE ${scheduled ? "s.listed=1 AND " : ""}s.starts_at>UTC_TIMESTAMP() AND u.role='professional' AND u.active=1 AND u.deleted_at IS NULL AND ${approvedProfessional}
       AND (? IS NULL OR s.professional_id=?)
       AND NOT EXISTS (
         SELECT 1 FROM appointments a JOIN slots busy ON busy.id=a.slot_id
         WHERE a.status<>'cancelled' AND (busy.professional_id=s.professional_id OR a.student_id=?)
           AND busy.starts_at<s.ends_at AND busy.ends_at>s.starts_at
       )
     ORDER BY s.starts_at,s.id`;
const lockSlot = (scheduled) => `SELECT s.* FROM slots s JOIN users u ON u.id=s.professional_id WHERE ${scheduled ? "s.listed=1 AND " : ""}s.id=? AND s.starts_at>UTC_TIMESTAMP() AND u.role='professional' AND u.active=1 AND u.deleted_at IS NULL AND ${approvedProfessional} FOR UPDATE`;
export const statements = {
  schedule_slots: slotList(true),
  schedule_book: lockSlot(true),
  schedule_manual: "SELECT id FROM slots WHERE professional_id=? AND starts_at<? AND ends_at>? AND (listed=1 OR recurring=0)",
  slot_owner: "SELECT professional_id FROM slots WHERE id=?",
  booking_owner: "SELECT s.professional_id FROM appointments a JOIN slots s ON s.id=a.slot_id WHERE a.id=?",
  account_2:
    "SELECT id,email,role,active,onboarding,email_verified_at FROM users WHERE role='admin' AND active=1 AND deleted_at IS NULL ORDER BY id FOR UPDATE",
  account_3: "SELECT * FROM users WHERE id=? AND deleted_at IS NULL FOR UPDATE",
  account_4: "DELETE FROM sessions WHERE user_id=?",
  account_clear_email_verifications: "DELETE FROM email_verifications WHERE user_id=?",
  account_clear_email_changes: "DELETE FROM account_email_changes WHERE user_id=?",
  account_delete_target: "SELECT id, role, active, email, email_verified_at, onboarding, deleted_at FROM users WHERE id=? FOR UPDATE",
  account_delete_dependencies: `SELECT
    (EXISTS (SELECT 1 FROM appointments a WHERE a.student_id=u.id)
      OR EXISTS (SELECT 1 FROM slots s JOIN appointments a ON a.slot_id=s.id WHERE s.professional_id=u.id)) AS appointments,
    (EXISTS (SELECT 1 FROM questionnaires q WHERE q.user_id=u.id)
      OR EXISTS (SELECT 1 FROM questionnaire_assignments a WHERE a.student_id=u.id OR a.professional_id=u.id)
      OR EXISTS (SELECT 1 FROM questionnaire_recipients r WHERE r.student_id=u.id)
      OR EXISTS (SELECT 1 FROM questionnaire_reviews r WHERE r.reviewer_id=u.id)
      OR EXISTS (SELECT 1 FROM questionnaire_versions v
        WHERE v.created_by=u.id OR v.target_student_id=u.id OR v.validated_by=u.id)) AS evaluations,
    (EXISTS (SELECT 1 FROM moods m WHERE m.user_id=u.id)
      OR EXISTS (SELECT 1 FROM activity_completions a WHERE a.user_id=u.id)) AS wellbeing,
    (EXISTS (SELECT 1 FROM posts p WHERE p.user_id=u.id)
      OR EXISTS (SELECT 1 FROM comments c WHERE c.user_id=u.id)
      OR EXISTS (SELECT 1 FROM reports r WHERE r.user_id=u.id)
      OR EXISTS (SELECT 1 FROM content c WHERE c.created_by=u.id)) AS community
    FROM users u WHERE u.id=?`,
  account_clear_likes: "DELETE FROM likes WHERE user_id=?",
  account_clear_favorites: "DELETE FROM favorites WHERE user_id=?",
  account_clear_notifications: "DELETE FROM notifications WHERE user_id=?",
  account_clear_slots: "DELETE FROM slots WHERE professional_id=?",
  account_preserve_audit: "UPDATE audit_log SET retained_actor_id=actor_id, actor_id=NULL WHERE actor_id=?",
  account_delete: "DELETE FROM users WHERE id=?",
  appointment_1:
    `SELECT u.id,u.name,u.specialty,u.license,
       p.professional_description AS professionalDescription,p.professional_headline AS professionalHeadline,
       p.professional_education AS professionalEducation,p.professional_experience AS professionalExperience,
       p.professional_care_areas AS professionalCareAreas,
       SHA2(p.photo,256) AS photoVersion
     FROM users u LEFT JOIN account_profiles p ON p.user_id=u.id
     WHERE u.role='professional' AND u.active=1 AND u.deleted_at IS NULL AND ${approvedProfessional}`,
  appointment_professional_photo:
    `SELECT p.photo FROM users u JOIN account_profiles p ON p.user_id=u.id
     WHERE u.id=? AND u.role='professional' AND u.active=1 AND u.deleted_at IS NULL AND ${approvedProfessional} AND p.photo IS NOT NULL`,
  appointment_2:
    slotList(false),
  appointment_3: "SELECT id FROM users WHERE id=? FOR UPDATE",
  appointment_4:
    "SELECT id FROM slots WHERE professional_id=? AND starts_at<? AND ends_at>?",
  appointment_5:
    "SELECT a.*,s.starts_at,s.ends_at,s.modality,s.location,s.professional_id,p.name AS professional_name,t.name AS student_name FROM appointments a JOIN slots s ON s.id=a.slot_id JOIN users p ON p.id=s.professional_id JOIN users t ON t.id=a.student_id WHERE (a.student_id=? OR s.professional_id=?) ORDER BY s.starts_at DESC LIMIT 25",
  appointment_5_count:
    `SELECT COUNT(*) AS total FROM appointments a JOIN slots s ON s.id=a.slot_id
      JOIN users p ON p.id=s.professional_id JOIN users t ON t.id=a.student_id
     WHERE (a.student_id=? OR s.professional_id=?)
       AND (?='' OR a.status=?)
       AND (?='' OR a.motive LIKE ? ESCAPE '!' OR p.name LIKE ? ESCAPE '!' OR t.name LIKE ? ESCAPE '!')`,
  appointment_5_page:
    `SELECT a.*,s.starts_at,s.ends_at,s.modality,s.location,s.professional_id,
            p.name AS professional_name,t.name AS student_name
       FROM appointments a JOIN slots s ON s.id=a.slot_id
       JOIN users p ON p.id=s.professional_id JOIN users t ON t.id=a.student_id
      WHERE (a.student_id=? OR s.professional_id=?)
        AND (?='' OR a.status=?)
        AND (?='' OR a.motive LIKE ? ESCAPE '!' OR p.name LIKE ? ESCAPE '!' OR t.name LIKE ? ESCAPE '!')
      ORDER BY CASE WHEN a.status='confirmed' AND s.starts_at>=UTC_TIMESTAMP() THEN 0 ELSE 1 END,
               CASE WHEN a.status='confirmed' AND s.starts_at>=UTC_TIMESTAMP() THEN s.starts_at END ASC,
               s.starts_at DESC,a.id DESC LIMIT ? OFFSET ?`,
  appointment_6: "SELECT id FROM users WHERE id=? FOR UPDATE",
  appointment_7:
    lockSlot(false),
  appointment_8:
    "SELECT a.id FROM appointments a JOIN slots s ON s.id=a.slot_id WHERE s.professional_id=? AND a.status<>'cancelled' AND s.starts_at<? AND s.ends_at>? LIMIT 1",
  appointment_9:
    "SELECT a.id FROM appointments a JOIN slots s ON s.id=a.slot_id WHERE a.student_id=? AND a.status<>'cancelled' AND s.starts_at<? AND s.ends_at>?",
  appointment_10:
    "SELECT a.*,s.professional_id,s.starts_at FROM appointments a JOIN slots s ON s.id=a.slot_id WHERE a.id=? FOR UPDATE",
  appointment_11:
    "SELECT DISTINCT t.id,t.name,t.email FROM users t JOIN appointments a ON a.student_id=t.id JOIN slots s ON s.id=a.slot_id WHERE s.professional_id=? AND a.status<>'cancelled'",
  appointment_patients_count:
    `SELECT COUNT(DISTINCT t.id) AS total FROM users t
       JOIN appointments a ON a.student_id=t.id JOIN slots s ON s.id=a.slot_id
      WHERE s.professional_id=? AND a.status<>'cancelled'
        AND (?='' OR t.name LIKE ? ESCAPE '!' OR t.email LIKE ? ESCAPE '!')`,
  appointment_patients_page:
    `SELECT DISTINCT t.id,t.name,t.email FROM users t
       JOIN appointments a ON a.student_id=t.id JOIN slots s ON s.id=a.slot_id
      WHERE s.professional_id=? AND a.status<>'cancelled'
        AND (?='' OR t.name LIKE ? ESCAPE '!' OR t.email LIKE ? ESCAPE '!')
      ORDER BY t.name,t.id LIMIT ? OFFSET ?`,
  appointment_12:
    "SELECT a.id,a.status FROM appointments a JOIN slots s ON s.id=a.slot_id WHERE a.id=? AND s.professional_id=?",
  appointment_13:
    "INSERT INTO session_notes (id,appointment_id,notes,next_steps) VALUES (UUID(),?,?,?) ON DUPLICATE KEY UPDATE notes=VALUES(notes),next_steps=VALUES(next_steps)",
  appointment_14:
    "SELECT notes,next_steps,updated_at FROM session_notes WHERE appointment_id=?",
  community_1:
    "SELECT id FROM posts WHERE id=? AND (status='published' OR user_id=?)",
  community_2:
    "SELECT p.id,p.category,p.body,p.status,p.created_at,(p.user_id=?) AS own,(SELECT COUNT(*) FROM likes l WHERE l.post_id=p.id) AS likes,EXISTS(SELECT 1 FROM likes l WHERE l.post_id=p.id AND l.user_id=?) AS liked FROM posts p WHERE p.status='published' OR p.user_id=? ORDER BY p.created_at DESC LIMIT 25",
  community_posts_count:
    `SELECT COUNT(*) AS total FROM posts p
      WHERE (p.status='published' OR p.user_id=?)
        AND (?='' OR p.status=?)
        AND (?='' OR p.category=?)
        AND (?='' OR p.category LIKE ? ESCAPE '!' OR p.body LIKE ? ESCAPE '!')`,
  community_posts_page:
    `SELECT p.id,p.category,p.body,p.status,p.created_at,(p.user_id=?) AS own,
            (SELECT COUNT(*) FROM likes l WHERE l.post_id=p.id) AS likes,
            EXISTS(SELECT 1 FROM likes l WHERE l.post_id=p.id AND l.user_id=?) AS liked
       FROM posts p
      WHERE (p.status='published' OR p.user_id=?)
        AND (?='' OR p.status=?)
        AND (?='' OR p.category=?)
        AND (?='' OR p.category LIKE ? ESCAPE '!' OR p.body LIKE ? ESCAPE '!')
      ORDER BY p.created_at DESC,p.id DESC LIMIT ? OFFSET ?`,
  community_19:
    "SELECT id,category,body,created_at FROM posts WHERE status='published' ORDER BY created_at DESC,id DESC LIMIT 6",
  community_3: "INSERT IGNORE INTO likes (user_id,post_id) VALUES (?,?)",
  community_4: "DELETE FROM likes WHERE user_id=? AND post_id=?",
  community_5:
    "SELECT id,body,status,created_at FROM comments WHERE post_id=? AND (status='published' OR user_id=?) ORDER BY created_at LIMIT 100",
  community_6:
    "SELECT id,body,category,status,created_at FROM posts WHERE status='pending' ORDER BY created_at DESC,id DESC",
  community_7:
    "SELECT id,body,post_id,status,created_at FROM comments WHERE status='pending' ORDER BY created_at DESC,id DESC",
  community_8:
    "SELECT r.id,r.post_id,r.reason,p.body,p.created_at FROM reports r JOIN posts p ON p.id=r.post_id WHERE r.resolved=0 ORDER BY p.created_at DESC,r.id DESC",
  wall_recipients: `SELECT id,role,active,deleted_at,email,onboarding,email_verified_at,professional_approved_at
    FROM users WHERE role=? AND active=1 AND deleted_at IS NULL AND id<>?`,
  wall_lock: "SELECT status,user_id FROM posts WHERE id=? FOR UPDATE",
  wall_announced: "SELECT 1 FROM audit_log WHERE target_id=? AND action IN ('wall.announced','moderation.published') LIMIT 1",
  community_9: "SELECT * FROM reports WHERE id=? FOR UPDATE",
  community_10:
    "SELECT c.*,EXISTS(SELECT 1 FROM favorites f WHERE f.content_id=c.id AND f.user_id=?) AS favorite FROM content c WHERE c.published=1 OR c.created_by=? ORDER BY c.created_at DESC",
  community_content_count:
    `SELECT COUNT(*) AS total FROM content c
      WHERE (c.published=1 OR c.created_by=?)
        AND (?='' OR c.kind=?)
        AND (?='' OR c.category=?)
        AND (?=0 OR EXISTS (SELECT 1 FROM favorites f WHERE f.content_id=c.id AND f.user_id=?))
        AND (?='' OR c.title LIKE ? ESCAPE '!' OR c.category LIKE ? ESCAPE '!' OR c.body LIKE ? ESCAPE '!')`,
  community_content_page:
    `SELECT c.*,EXISTS(SELECT 1 FROM favorites f WHERE f.content_id=c.id AND f.user_id=?) AS favorite
       FROM content c
      WHERE (c.published=1 OR c.created_by=?)
        AND (?='' OR c.kind=?)
        AND (?='' OR c.category=?)
        AND (?=0 OR EXISTS (SELECT 1 FROM favorites f WHERE f.content_id=c.id AND f.user_id=?))
        AND (?='' OR c.title LIKE ? ESCAPE '!' OR c.category LIKE ? ESCAPE '!' OR c.body LIKE ? ESCAPE '!')
      ORDER BY CASE WHEN c.kind='story' AND c.url<>'' THEN 0 ELSE 1 END,c.created_at DESC,c.id DESC
      LIMIT ? OFFSET ?`,
  community_content_categories:
    `SELECT DISTINCT c.category FROM content c
      WHERE (c.published=1 OR c.created_by=?) AND (?='' OR c.kind=?)
      ORDER BY c.category`,
  community_11: "SELECT created_by FROM content WHERE id=?",
  community_12: "SELECT id FROM content WHERE id=? AND published=1",
  community_13:
    "INSERT IGNORE INTO favorites (user_id,content_id) VALUES (?,?)",
  community_14: "DELETE FROM favorites WHERE user_id=? AND content_id=?",
  community_15:
    "SELECT a.*,u.name AS actor FROM audit_log a LEFT JOIN users u ON u.id=a.actor_id WHERE a.action NOT LIKE 'questionnaire.private.%' ORDER BY a.id DESC LIMIT 200",
  community_16:
    "SELECT SUM(role='student') AS students,SUM(role='professional') AS professionals,SUM(role='admin') AS admins FROM users WHERE deleted_at IS NULL",
  community_17: "SELECT COUNT(*) AS pending FROM posts WHERE status='pending'",
  community_18:
    "SELECT COUNT(*) AS upcoming FROM appointments a JOIN slots s ON s.id=a.slot_id WHERE (a.student_id=? OR s.professional_id=?) AND a.status='confirmed' AND s.starts_at>UTC_TIMESTAMP()",
  wellbeing_1:
    "SELECT id,mood,note,created_at FROM moods WHERE user_id=? ORDER BY created_at DESC LIMIT 365",
  wellbeing_2:
    "SELECT id,activity,day FROM activity_completions WHERE user_id=? ORDER BY day DESC LIMIT 365",
  wellbeing_3:
    "SELECT id,answers,created_at FROM questionnaires WHERE user_id=? AND version_id IS NULL ORDER BY created_at DESC",
  wellbeing_4:
    "SELECT id,message,is_read,created_at FROM notifications WHERE user_id=? ORDER BY created_at DESC,id DESC LIMIT 25",
  wellbeing_notifications_count:
    `SELECT COUNT(*) AS total FROM notifications
      WHERE user_id=? AND (?='' OR is_read=?)
        AND (?='' OR message LIKE ? ESCAPE '!')`,
  wellbeing_notifications_page:
    `SELECT id,message,is_read,created_at FROM notifications
      WHERE user_id=? AND (?='' OR is_read=?)
        AND (?='' OR message LIKE ? ESCAPE '!')
      ORDER BY created_at DESC,id DESC LIMIT ? OFFSET ?`,
  wellbeing_unread_count: "SELECT COUNT(*) AS total FROM notifications WHERE user_id=? AND is_read=0",
  wellbeing_5: "UPDATE notifications SET is_read=1 WHERE id=? AND user_id=?",
  auth_1: "SELECT u.*,p.photo IS NOT NULL AS has_photo FROM users u LEFT JOIN account_profiles p ON p.user_id=u.id WHERE u.email=? AND u.deleted_at IS NULL",
  auth_2:
    "SELECT u.*,TIMESTAMPDIFF(SECOND,UTC_TIMESTAMP(),s.expires_at) AS idle_seconds,p.photo IS NOT NULL AS has_photo FROM users u JOIN sessions s ON s.user_id=u.id LEFT JOIN account_profiles p ON p.user_id=u.id WHERE s.token_hash=? AND s.expires_at>UTC_TIMESTAMP() AND u.active=1 AND u.deleted_at IS NULL",
  auth_activity: `
    UPDATE sessions
       SET expires_at = LEAST(?, GREATEST(expires_at, TIMESTAMPADD(SECOND, ?, UTC_TIMESTAMP())))
     WHERE token_hash = ? AND expires_at > UTC_TIMESTAMP()`,
  auth_3: "DELETE FROM sessions WHERE token_hash=?",
  auth_4: "SELECT * FROM users WHERE id=?",
  auth_5: "SELECT * FROM users WHERE id=?",
  auth_6: "DELETE FROM sessions WHERE user_id=?",
  auth_7:
    "SELECT * FROM users WHERE email=? AND active=1 AND deleted_at IS NULL",
  auth_8:
    "SELECT * FROM password_resets WHERE token_hash=? AND expires_at>UTC_TIMESTAMP() FOR UPDATE",
  auth_9: "DELETE FROM password_resets WHERE user_id=?",
  auth_10: "DELETE FROM sessions WHERE user_id=?",
  auth_reset_owner: "SELECT user_id FROM password_resets WHERE token_hash=?",
  verification_owner: "SELECT id FROM users WHERE verification_token_hash=?",
  verification_latest:
    "SELECT * FROM email_verifications WHERE user_id=? ORDER BY created_at DESC, id DESC LIMIT 1 FOR UPDATE",
  verification_quota:
    "SELECT COUNT(*) AS total FROM email_verifications WHERE (user_id=? OR email=?) AND created_at>=UTC_TIMESTAMP(3) - INTERVAL 1 HOUR",
  verification_consume_all:
    "UPDATE email_verifications SET consumed_at=UTC_TIMESTAMP() WHERE user_id=? AND consumed_at IS NULL",
  verification_consume:
    "UPDATE email_verifications SET consumed_at=UTC_TIMESTAMP() WHERE id=? AND consumed_at IS NULL",
  verification_sent:
    "UPDATE email_verifications SET sent_at=UTC_TIMESTAMP() WHERE id=?",
  verification_attempt:
    "UPDATE email_verifications SET attempts=attempts+1 WHERE id=?",
};

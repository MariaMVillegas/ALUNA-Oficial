-- Datos ficticios para demostración local. No usar en producción.
USE aluna;
START TRANSACTION;
INSERT INTO users (id,name,email,password_hash,role,active,career,specialty) VALUES
('10000000-0000-4000-8000-000000000001','Administrador ALUNA','admin@aluna.test','1f0a2213901462ba675831a334c3226f:1df7622056eb2535a693e9cfad5d97317898761783746a0a4e2b990e119a8f9cfd0b306ba5fc91d0be7e2df34af1e161695a276c23e737f8fbbd7dcc6f98a92d','admin',1,'',''),
('10000000-0000-4000-8000-000000000002','Profesional Demo 1','profesional1@aluna.test','9460b661d279b2e4327f41eadb8abaf0:062e3bbb8920db0f9d10e1bb4b476708587e28af194b6291f4817992364535e8a3a69ae1afd93e9faa5a599dd08bc4ef9e891f9ecbd2890eaae3f5a6f4169f6a','professional',1,'','Psicología educativa'),
('10000000-0000-4000-8000-000000000003','Profesional Demo 2','profesional2@aluna.test','2c8c38748e0ea346fc4ab7a029443093:bbe45c1ebda2216be91679b3e57dae0d54522c2104f6b40cbe71327c2fd6daa9af4fadb91de49003d0077bb919abc0eaaeb457febaaa189a3314a8c3dcc471c9','professional',1,'','Orientación psicológica'),
('10000000-0000-4000-8000-000000000004','Estudiante Demo 1','estudiante1@aluna.test','25a457dcf0e6a0dddaafb55adea9483d:505cd1200e5dacc753df6de0a5718cdb7ad38739833a60a21bd9c3f62a5790c393c555d73e1a65458244bec13a5f11ac03999375042c4788c8dd93f9314d874f','student',1,'Ingeniería Informática',''),
('10000000-0000-4000-8000-000000000005','Estudiante Demo 2','estudiante2@aluna.test','c598f4e698f824939d21f2a814dca9d1:cf1f18bb81251b74cb718eb13cfb22177b021895c353bbe35c6221e446d673348c3e5fab8cd8617fc8851f76a22fe0197921b1e602dac35648f63f3bc39b7a7c','student',1,'Ingeniería Informática','')
ON DUPLICATE KEY UPDATE id=id;

INSERT IGNORE INTO slots (id,professional_id,starts_at,ends_at,modality,location) VALUES
('10000000-0000-4000-8000-000000000011','10000000-0000-4000-8000-000000000002',TIMESTAMP(DATE_ADD(UTC_DATE(),INTERVAL 1 DAY),'15:00:00'),TIMESTAMP(DATE_ADD(UTC_DATE(),INTERVAL 1 DAY),'15:45:00'),'Presencial','Consultorio demo'),
('10000000-0000-4000-8000-000000000012','10000000-0000-4000-8000-000000000003',TIMESTAMP(DATE_ADD(UTC_DATE(),INTERVAL 2 DAY),'16:00:00'),TIMESTAMP(DATE_ADD(UTC_DATE(),INTERVAL 2 DAY),'16:45:00'),'Presencial','Consultorio demo'),
('10000000-0000-4000-8000-000000000013','10000000-0000-4000-8000-000000000002',TIMESTAMP(DATE_ADD(UTC_DATE(),INTERVAL 3 DAY),'15:00:00'),TIMESTAMP(DATE_ADD(UTC_DATE(),INTERVAL 3 DAY),'15:45:00'),'Presencial','Consultorio demo');
INSERT IGNORE INTO appointments (id,slot_id,student_id,motive,status) VALUES ('10000000-0000-4000-8000-000000000021','10000000-0000-4000-8000-000000000011','10000000-0000-4000-8000-000000000004','Orientación académica (demo)','confirmed');
INSERT IGNORE INTO moods (id,user_id,mood,note) VALUES ('10000000-0000-4000-8000-000000000031','10000000-0000-4000-8000-000000000004',4,'Registro ficticio de bienestar'),('10000000-0000-4000-8000-000000000032','10000000-0000-4000-8000-000000000005',3,'Registro de ejemplo');
INSERT IGNORE INTO posts (id,user_id,category,body,status) VALUES ('10000000-0000-4000-8000-000000000041','10000000-0000-4000-8000-000000000004','Bienestar','Hoy organicé mi tiempo de estudio.','published'),('10000000-0000-4000-8000-000000000042','10000000-0000-4000-8000-000000000005','Bienestar','Compartamos hábitos de descanso.','pending');
INSERT IGNORE INTO comments (id,post_id,user_id,body,status) VALUES ('10000000-0000-4000-8000-000000000051','10000000-0000-4000-8000-000000000041','10000000-0000-4000-8000-000000000005','Gracias por compartir.','published');
INSERT IGNORE INTO likes (user_id,post_id) VALUES ('10000000-0000-4000-8000-000000000005','10000000-0000-4000-8000-000000000041');
INSERT IGNORE INTO content (id,kind,title,category,body,created_by) VALUES ('10000000-0000-4000-8000-000000000061','resource','Pausas durante el estudio','Bienestar','Organiza descansos breves durante tus sesiones de estudio.','10000000-0000-4000-8000-000000000002'),('10000000-0000-4000-8000-000000000062','story','Un día a la vez','Bienestar','Cada pequeño avance cuenta.','10000000-0000-4000-8000-000000000001');
INSERT IGNORE INTO favorites (user_id,content_id) VALUES ('10000000-0000-4000-8000-000000000004','10000000-0000-4000-8000-000000000061');
INSERT IGNORE INTO notifications (id,user_id,message) VALUES ('10000000-0000-4000-8000-000000000071','10000000-0000-4000-8000-000000000004','Bienvenido a ALUNA. Tienes una cita de demostración.'),('10000000-0000-4000-8000-000000000072','10000000-0000-4000-8000-000000000002','Tienes una reserva de demostración.');
COMMIT;

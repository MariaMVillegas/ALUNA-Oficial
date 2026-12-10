-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Servidor: 127.0.0.1
-- Tiempo de generación: 10-12-2026 a las 16:18:08
-- Versión del servidor: 10.4.32-MariaDB
-- Versión de PHP: 8.1.25

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Base de datos: `aluna`
--

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `account_email_changes`
--

CREATE TABLE `account_email_changes` (
  `user_id` char(36) NOT NULL,
  `new_email` varchar(190) NOT NULL,
  `credentials_hash` char(64) NOT NULL,
  `token_hash` char(64) NOT NULL,
  `code_hash` char(64) NOT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `expires_at` datetime NOT NULL,
  `attempts` tinyint(3) UNSIGNED NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `account_profiles`
--

CREATE TABLE `account_profiles` (
  `user_id` char(36) NOT NULL,
  `professional_description` varchar(500) NOT NULL DEFAULT '',
  `professional_headline` varchar(120) NOT NULL DEFAULT '',
  `professional_education` varchar(1200) NOT NULL DEFAULT '',
  `professional_experience` varchar(1200) NOT NULL DEFAULT '',
  `professional_care_areas` varchar(1000) NOT NULL DEFAULT '',
  `photo` mediumblob DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `activity_completions`
--

CREATE TABLE `activity_completions` (
  `id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `activity` varchar(100) NOT NULL,
  `day` date NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `appointments`
--

CREATE TABLE `appointments` (
  `id` char(36) NOT NULL,
  `slot_id` char(36) NOT NULL,
  `student_id` char(36) NOT NULL,
  `motive` varchar(500) NOT NULL,
  `status` enum('confirmed','cancelled','completed') NOT NULL DEFAULT 'confirmed',
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `audit_log`
--

CREATE TABLE `audit_log` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `actor_id` char(36) DEFAULT NULL,
  `retained_actor_id` char(36) DEFAULT NULL,
  `action` varchar(100) NOT NULL,
  `target_id` char(36) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `audit_log`
--

INSERT INTO `audit_log` (`id`, `actor_id`, `retained_actor_id`, `action`, `target_id`, `created_at`) VALUES
(1, '46a8fb6f-4b05-425f-8675-e2e46a8a7fb7', NULL, 'account.verify_email', '46a8fb6f-4b05-425f-8675-e2e46a8a7fb7', '2026-12-10 12:50:58'),
(2, '10000000-0000-4000-8000-000000000001', NULL, 'account.create', '197da743-b9e4-442b-965c-ac098100aaa9', '2026-12-10 12:54:07'),
(3, '197da743-b9e4-442b-965c-ac098100aaa9', NULL, 'account.verify_email', '197da743-b9e4-442b-965c-ac098100aaa9', '2026-12-10 13:05:43'),
(4, '46a8fb6f-4b05-425f-8675-e2e46a8a7fb7', NULL, 'questionnaire.private.save', 'a82d4441-018c-44a2-b996-ec475d3c3d05', '2026-12-10 13:09:07');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `comments`
--

CREATE TABLE `comments` (
  `id` char(36) NOT NULL,
  `post_id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `body` text NOT NULL,
  `status` enum('pending','published','hidden') NOT NULL DEFAULT 'pending',
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `content`
--

CREATE TABLE `content` (
  `id` char(36) NOT NULL,
  `kind` enum('story','resource') NOT NULL,
  `title` varchar(180) NOT NULL,
  `category` varchar(80) NOT NULL,
  `body` mediumtext NOT NULL,
  `url` varchar(500) NOT NULL DEFAULT '',
  `published` tinyint(1) NOT NULL DEFAULT 1,
  `created_by` char(36) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `content`
--

INSERT INTO `content` (`id`, `kind`, `title`, `category`, `body`, `url`, `published`, `created_by`, `created_at`) VALUES
('10000000-0000-4000-8000-000000000071', 'story', 'El faro entre la niebla', 'Para dormir', 'En una pequeña isla, un faro iluminaba el mar cada noche. Cuando la niebla cubría el horizonte, su luz seguía girando, tranquila y constante. Un viajero encontró refugio junto a la ventana del faro. Escuchó las olas y dejó que sus pensamientos pasaran sin perseguirlos. No tenía que resolver nada aquella noche. Poco a poco, el viento se hizo suave. El viajero cerró los ojos, sabiendo que podía descansar hasta la mañana.', '/aluna/audio/faro.mp3', 1, NULL, '2026-12-01 14:50:46'),
('10000000-0000-4000-8000-000000000072', 'story', 'Un nuevo amanecer', 'Autoestima', 'Una joven caminaba por la orilla del río cuando vio aparecer los primeros rayos del sol. Recordó que cada día tiene un comienzo distinto. No necesitaba hacerlo todo perfecto. Podía avanzar a su ritmo, apreciar las pequeñas cosas y aprender de sus pasos. Se sentó junto al agua y observó cómo la luz cambiaba lentamente. Al regresar a casa, llevó consigo una idea sencilla: hoy podía empezar de nuevo.', '/aluna/audio/amanecer.mp3', 1, NULL, '2026-12-01 14:50:46'),
('10000000-0000-4000-8000-000000000073', 'story', 'El bosque tranquilo', 'Ansiedad', 'En un bosque de árboles altos, un sendero llevaba a un claro silencioso. Allí, las hojas se movían con la brisa y un arroyo recorría las piedras. Una caminante se sentó a escuchar. Respiró a su propio ritmo y observó los colores del paisaje. No había prisa por llegar a ningún sitio. Cuando decidió seguir, guardó el recuerdo de aquel pequeño espacio de tranquilidad.', '/aluna/audio/bosque.mp3', 1, NULL, '2026-12-01 14:50:46'),
('10000000-0000-4000-8000-000000000074', 'story', 'Cielo de lavanda', 'Naturaleza', 'Al caer la tarde, el cielo se tiñó de lavanda sobre un jardín de flores. Un pequeño colibrí encontró una rama donde reposar. Desde allí miró las nubes y escuchó el sonido de las hojas. La noche llegó lentamente, mientras las estrellas aparecían una a una. El jardín quedó en calma. El colibrí recogió sus alas y descansó, esperando la luz del nuevo día.', '/aluna/audio/cielo.mp3', 1, NULL, '2026-12-01 14:50:46'),
('764e97c3-84f9-4804-97e8-7bc23a22673a', 'story', 'El Nacimiento del Sol y la Luna', 'Para Dormir', 'Cuando la tierra estaba en la oscuridad, cuando era siempre de noche, los poderosos que vivían en el cielo se reunieron para crear el sol y que hubiera luz en la tierra.\n\n—Necesitamos luz.\n—¿Cómo haremos? Dímelo tú a ver qué podemos hacer.\n—Una buena luz, por favor, habría que encontrar.\n\nEn una ciudad celeste encendieron una enorme hoguera. Aquel poderoso que quisiera convertirse en el sol debía arrojarse en ella. Había dos que querían hacerlo. Uno era grande, fuerte, hermoso y rico; estaba vestido con ropas de lujo y adornado con piedras preciosas.\n\n—Si yo fuera el sol podrían quedarse con mi oro y mis joyas —decía orgulloso.\n\nEl otro era pequeño, débil, feo y pobre; su piel estaba cubierta de llagas y estaba vestido con su ropa de trabajo.\n\n—Yo no tengo riquezas que ofrecerles, pero les prometo que, como el sol, siempre los calentaré con la fuerza de mi corazón y con mis buenos sentimientos —dijo el pequeño hombre.\n\nCuando llegó la hora de arrojarse a la enorme hoguera, el hombre grande y rico no se atrevió, tuvo miedo y salió corriendo. Entonces, el pequeñito, pero muy valiente, se arrojó a la hoguera sin dudarlo. En ella se quemó y salió de ella convertido en el sol. Cuando el otro lo vio, sintió vergüenza y también se arrojó a la hoguera. En ella se quemó y en el cielo apareció otro sol. Los poderosos estuvieron de acuerdo en que no podían existir dos soles en el cielo, así que decidieron apagar a aquel que había sido creado por el guerrero grande y fuerte. Para hacerlo, tomaron un conejo por las patas y con mucha fuerza lo lanzaron contra él. Su brillo disminuyó de inmediato y quedó convertido en la luna. Por eso, hasta la fecha, se puede ver reflejada en la luna la figura del conejo que acabó con su luz.', '/api/story-audio/9e1f2028-073e-4de6-bd93-74ebfd72f659.mp3', 1, NULL, '2026-12-01 20:25:51');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `email_verifications`
--

CREATE TABLE `email_verifications` (
  `id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `email` varchar(190) NOT NULL,
  `code_hash` char(64) NOT NULL,
  `expires_at` datetime(3) NOT NULL,
  `attempts` tinyint(3) UNSIGNED NOT NULL DEFAULT 0,
  `sent_at` datetime DEFAULT NULL,
  `consumed_at` datetime DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ;

--
-- Volcado de datos para la tabla `email_verifications`
--

INSERT INTO `email_verifications` (`id`, `user_id`, `email`, `code_hash`, `expires_at`, `attempts`, `sent_at`, `consumed_at`, `created_at`) VALUES
('1d658370-fe58-4a2d-8e1f-7bc45b56a25c', '197da743-b9e4-442b-965c-ac098100aaa9', 'leeluzmasandra@gmail.com', '8d4285b0179cc7262e0a01306892b727b70645c8856c0e8e6b17903728d07391', '2026-12-10 13:15:16.214', 0, '2026-12-10 13:05:20', '2026-12-10 13:05:43', '2026-12-10 13:05:16.214'),
('4312c09e-4500-4bf0-88c7-65e19488ab4f', '46a8fb6f-4b05-425f-8675-e2e46a8a7fb7', '222196@unamba.edu.pe', '510d5ca1c841155b5d7603a54b9fada47a165f6d8f2dc3ca6da5daec784caffa', '2026-12-10 13:00:35.555', 0, '2026-12-10 12:50:39', '2026-12-10 12:50:58', '2026-12-10 12:50:35.555');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `favorites`
--

CREATE TABLE `favorites` (
  `user_id` char(36) NOT NULL,
  `content_id` char(36) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `likes`
--

CREATE TABLE `likes` (
  `user_id` char(36) NOT NULL,
  `post_id` char(36) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `moods`
--

CREATE TABLE `moods` (
  `id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `mood` tinyint(4) NOT NULL,
  `note` text NOT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `notifications`
--

CREATE TABLE `notifications` (
  `id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `message` varchar(500) NOT NULL,
  `is_read` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `password_resets`
--

CREATE TABLE `password_resets` (
  `token_hash` char(64) NOT NULL,
  `user_id` char(36) NOT NULL,
  `expires_at` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `posts`
--

CREATE TABLE `posts` (
  `id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `category` varchar(60) NOT NULL,
  `body` text NOT NULL,
  `status` enum('pending','published','hidden') NOT NULL DEFAULT 'pending',
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `questionnaires`
--

CREATE TABLE `questionnaires` (
  `id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `answers` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`answers`)),
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `version_id` char(36) DEFAULT NULL,
  `state` enum('draft','submitted') NOT NULL DEFAULT 'submitted',
  `submitted_at` datetime DEFAULT NULL,
  `revision` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `recipient_id` char(36) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `questionnaires`
--

INSERT INTO `questionnaires` (`id`, `user_id`, `answers`, `created_at`, `version_id`, `state`, `submitted_at`, `revision`, `recipient_id`) VALUES
('a82d4441-018c-44a2-b996-ec475d3c3d05', '46a8fb6f-4b05-425f-8675-e2e46a8a7fb7', '[0,null,null,null,null,null,null,null]', '2026-12-10 13:09:00', '00000000-0000-4000-8000-000000000018', 'draft', NULL, 1, NULL);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `questionnaire_assignments`
--

CREATE TABLE `questionnaire_assignments` (
  `id` char(36) NOT NULL,
  `student_id` char(36) NOT NULL,
  `professional_id` char(36) NOT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `ended_at` datetime DEFAULT NULL,
  `active_student_id` char(36) GENERATED ALWAYS AS (if(`ended_at` is null,`student_id`,NULL)) STORED
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `questionnaire_consents`
--

CREATE TABLE `questionnaire_consents` (
  `id` char(36) NOT NULL,
  `submission_id` char(36) NOT NULL,
  `assignment_id` char(36) DEFAULT NULL,
  `policy_version` varchar(40) NOT NULL,
  `granted_at` datetime NOT NULL DEFAULT current_timestamp(),
  `revoked_at` datetime DEFAULT NULL,
  `active_assignment_id` char(36) GENERATED ALWAYS AS (if(`revoked_at` is null,`assignment_id`,NULL)) STORED,
  `scope` enum('assignment','team','creator') NOT NULL DEFAULT 'assignment',
  `active_scope` varchar(12) GENERATED ALWAYS AS (if(`revoked_at` is null and `scope` <> 'assignment',`scope`,NULL)) STORED
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `questionnaire_recipients`
--

CREATE TABLE `questionnaire_recipients` (
  `id` char(36) NOT NULL,
  `version_id` char(36) NOT NULL,
  `student_id` char(36) NOT NULL,
  `assigned_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `questionnaire_reviews`
--

CREATE TABLE `questionnaire_reviews` (
  `id` char(36) NOT NULL,
  `consent_id` char(36) NOT NULL,
  `state` enum('in_review','reviewed') NOT NULL DEFAULT 'in_review',
  `observation` text NOT NULL,
  `recommendation` text NOT NULL,
  `activity` varchar(100) NOT NULL DEFAULT '',
  `suggest_appointment` tinyint(1) NOT NULL DEFAULT 0,
  `shared_at` datetime DEFAULT NULL,
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `reviewer_id` char(36) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `questionnaire_versions`
--

CREATE TABLE `questionnaire_versions` (
  `id` char(36) NOT NULL,
  `family_id` char(36) NOT NULL,
  `version` int(10) UNSIGNED NOT NULL,
  `title` varchar(180) NOT NULL,
  `description` varchar(500) NOT NULL,
  `category` varchar(80) NOT NULL,
  `questions` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`questions`)),
  `state` enum('draft','validated','published','inactive') NOT NULL DEFAULT 'draft',
  `validated_by` char(36) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `created_by` char(36) DEFAULT NULL,
  `audience` enum('individual','all') DEFAULT NULL,
  `target_student_id` char(36) DEFAULT NULL,
  `deadline` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `questionnaire_versions`
--

INSERT INTO `questionnaire_versions` (`id`, `family_id`, `version`, `title`, `description`, `category`, `questions`, `state`, `validated_by`, `created_at`, `created_by`, `audience`, `target_student_id`, `deadline`) VALUES
('00000000-0000-4000-8000-000000000018', '00000000-0000-4000-8000-000000000018', 1, 'Cuestionario de bienestar', 'Reflexiona sobre tu bienestar emocional. Este cuestionario no genera un diagnóstico.', 'Bienestar emocional', '[{\"text\":\"En las últimas dos semanas, ¿con qué frecuencia te has sentido sin ánimo?\",\"options\":[\"Nunca\",\"Algunas veces\",\"Frecuentemente\",\"Siempre\"]},{\"text\":\"¿Con qué frecuencia te cuesta controlar la preocupación?\",\"options\":[\"Nunca\",\"Algunas veces\",\"Frecuentemente\",\"Siempre\"]},{\"text\":\"¿Has tenido dificultad para concentrarte en tus actividades académicas?\",\"options\":[\"Nunca\",\"Algunas veces\",\"Frecuentemente\",\"Siempre\"]},{\"text\":\"¿Sientes que cuentas con alguien cuando necesitas hablar?\",\"options\":[\"Nunca\",\"Algunas veces\",\"Frecuentemente\",\"Siempre\"]},{\"text\":\"¿Tu descanso ha sido reparador durante la última semana?\",\"options\":[\"Nunca\",\"Algunas veces\",\"Frecuentemente\",\"Siempre\"]},{\"text\":\"¿Has podido disfrutar de las actividades que normalmente te agradan?\",\"options\":[\"Nunca\",\"Algunas veces\",\"Frecuentemente\",\"Siempre\"]},{\"text\":\"¿Te has sentido con energía suficiente para tus actividades cotidianas?\",\"options\":[\"Nunca\",\"Algunas veces\",\"Frecuentemente\",\"Siempre\"]},{\"text\":\"¿Sientes que puedes pedir ayuda cuando la necesitas?\",\"options\":[\"Nunca\",\"Algunas veces\",\"Frecuentemente\",\"Siempre\"]}]', 'published', NULL, '2026-12-10 07:49:25', NULL, NULL, NULL, NULL);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `reports`
--

CREATE TABLE `reports` (
  `id` char(36) NOT NULL,
  `post_id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `reason` varchar(500) NOT NULL,
  `resolved` tinyint(1) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `sessions`
--

CREATE TABLE `sessions` (
  `token_hash` char(64) NOT NULL,
  `user_id` char(36) NOT NULL,
  `expires_at` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `sessions`
--

INSERT INTO `sessions` (`token_hash`, `user_id`, `expires_at`) VALUES
('134bf1507250fa2bab40d3d5072176777d5435ec1ec422965a3a4a60a9b09f64', '46a8fb6f-4b05-425f-8675-e2e46a8a7fb7', '2027-01-09 13:06:26');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `session_notes`
--

CREATE TABLE `session_notes` (
  `id` char(36) NOT NULL,
  `appointment_id` char(36) NOT NULL,
  `notes` text NOT NULL,
  `next_steps` text NOT NULL,
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `slots`
--

CREATE TABLE `slots` (
  `id` char(36) NOT NULL,
  `professional_id` char(36) NOT NULL,
  `starts_at` datetime NOT NULL,
  `ends_at` datetime NOT NULL,
  `modality` enum('Videollamada','Presencial') NOT NULL,
  `location` varchar(500) NOT NULL DEFAULT ''
) ;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `users`
--

CREATE TABLE `users` (
  `id` char(36) NOT NULL,
  `name` varchar(120) NOT NULL,
  `email` varchar(190) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `role` enum('student','professional','admin') NOT NULL,
  `active` tinyint(1) NOT NULL DEFAULT 1,
  `deleted_at` datetime DEFAULT NULL,
  `phone` varchar(30) NOT NULL DEFAULT '',
  `career` varchar(120) NOT NULL DEFAULT '',
  `specialty` varchar(120) NOT NULL DEFAULT '',
  `license` varchar(60) NOT NULL DEFAULT '',
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `first_name` varchar(60) NOT NULL DEFAULT '',
  `last_name` varchar(59) NOT NULL DEFAULT '',
  `email_verified_at` datetime DEFAULT NULL,
  `terms_accepted_at` datetime DEFAULT NULL,
  `terms_version` varchar(32) DEFAULT NULL,
  `onboarding` enum('legacy','email','invited') NOT NULL DEFAULT 'legacy',
  `professional_approved_at` datetime DEFAULT NULL,
  `verification_token_hash` char(64) DEFAULT NULL,
  `verification_token_expires_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `users`
--

INSERT INTO `users` (`id`, `name`, `email`, `password_hash`, `role`, `active`, `deleted_at`, `phone`, `career`, `specialty`, `license`, `created_at`, `first_name`, `last_name`, `email_verified_at`, `terms_accepted_at`, `terms_version`, `onboarding`, `professional_approved_at`, `verification_token_hash`, `verification_token_expires_at`) VALUES
('10000000-0000-4000-8000-000000000001', 'Administrador ALUNA', 'admin@aluna.test', '6e3ea961d3fc54ea7c2b857f3a587872:fd8085d1d2e22b2a205b5b334e8c885a737f2f68128c719f10c184a7793869db2b77ec2307e589dc9c2d7eb42b6e37ad1c32a56648b736a64064e56a5e3e8804', 'admin', 1, NULL, '', '', '', '', '2026-12-10 07:49:25', '', '', NULL, NULL, NULL, 'legacy', NULL, NULL, NULL),
('10000000-0000-4000-8000-000000000002', 'Profesional Demo 1', 'profesional1@aluna.test', '8ee95253b2d3f4563ed454d023c5286e:d576e799f20cf562f037b3320164e4b30e74b1c325119513184b2d6937ca462890c7946dba8c0e74d8a9ae4763bd6352d32d0811ee2e0dc68bfc61260283deb6', 'professional', 1, NULL, '', '', 'Psicología educativa', '', '2026-12-10 07:49:25', '', '', NULL, NULL, NULL, 'legacy', NULL, NULL, NULL),
('10000000-0000-4000-8000-000000000003', 'Profesional Demo 2', 'profesional2@aluna.test', '29926a98cc2891ae1a7d35e265900fc5:a04498935ba9428ef9f4cd78df08862337cde4e6b944cb06313468038bb5c9d4d1dfe07549d4d804fba9babaf6498782e6476b74ecc5aa9694d7e28d16c2ac7c', 'professional', 1, NULL, '', '', 'Orientación psicológica', '', '2026-12-10 07:49:25', '', '', NULL, NULL, NULL, 'legacy', NULL, NULL, NULL),
('10000000-0000-4000-8000-000000000004', 'Estudiante Demo 1', 'estudiante1@aluna.test', '849083f751a096690416dd48ca00ad14:c6ccd0e6999dcab767141783f79c84eb0da55897e5bc629d0859217df6b3451977419a42ff87b3d5b538abf989bd1cce430a9d8fdc37f808b34d0250ed53341e', 'student', 1, NULL, '', 'Ingeniería Informática', '', '', '2026-12-10 07:49:25', '', '', NULL, NULL, NULL, 'legacy', NULL, NULL, NULL),
('10000000-0000-4000-8000-000000000005', 'Estudiante Demo 2', 'estudiante2@aluna.test', 'd69f0b4a3eeaf515c12b959f2fb8e523:d160d5953d2a81664c7c3ec97fccc60bb4df391f6bf8d75386361a47a677368b2d9186f5c538f63146c44ec573252f9ef85040ba417a595f14ff4e2e7fd1a32d', 'student', 1, NULL, '', 'Ingeniería Informática', '', '', '2026-12-10 07:49:25', '', '', NULL, NULL, NULL, 'legacy', NULL, NULL, NULL),
('197da743-b9e4-442b-965c-ac098100aaa9', 'lucia gutierrez', 'leeluzmasandra@gmail.com', '231753ce3f57515ba83e0054e69febd4:b7213b6dd4e5290faf5a21a9c170babe7ec65ed136e38763eb7efb27b1cf8c7142b9e970cc661ee4477d3e21ab4038327ac429529d25e692c79a454e0dd290c7', 'admin', 1, NULL, '', '', '', '', '2026-12-10 12:54:07', '', '', '2026-12-10 13:05:43', NULL, NULL, 'email', NULL, NULL, NULL),
('46a8fb6f-4b05-425f-8675-e2e46a8a7fb7', 'maria villegas', '222196@unamba.edu.pe', '7d0e690d6a3cd243399c8ebe213e7fb7:dfddb8a502cdcd8d1e66886f1624ec37e4cf490a8512ece046897307c33e3d569b6bc4e2d4aaba5530f70519c454c7e3f02548294948bd52ca73fd22c446cd89', 'student', 1, NULL, '+51973102756', '', '', '', '2026-12-10 12:50:35', 'maria', 'villegas', '2026-12-10 12:50:58', '2026-12-10 12:50:35', '2026-12-05', 'email', NULL, NULL, NULL);

--
-- Índices para tablas volcadas
--

--
-- Indices de la tabla `account_email_changes`
--
ALTER TABLE `account_email_changes`
  ADD PRIMARY KEY (`user_id`);

--
-- Indices de la tabla `account_profiles`
--
ALTER TABLE `account_profiles`
  ADD PRIMARY KEY (`user_id`);

--
-- Indices de la tabla `activity_completions`
--
ALTER TABLE `activity_completions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `user_id` (`user_id`,`activity`,`day`);

--
-- Indices de la tabla `appointments`
--
ALTER TABLE `appointments`
  ADD PRIMARY KEY (`id`),
  ADD KEY `slot_id` (`slot_id`,`status`),
  ADD KEY `student_id` (`student_id`,`status`);

--
-- Indices de la tabla `audit_log`
--
ALTER TABLE `audit_log`
  ADD PRIMARY KEY (`id`),
  ADD KEY `actor_id` (`actor_id`);

--
-- Indices de la tabla `comments`
--
ALTER TABLE `comments`
  ADD PRIMARY KEY (`id`),
  ADD KEY `post_id` (`post_id`),
  ADD KEY `user_id` (`user_id`);

--
-- Indices de la tabla `content`
--
ALTER TABLE `content`
  ADD PRIMARY KEY (`id`),
  ADD KEY `created_by` (`created_by`);

--
-- Indices de la tabla `email_verifications`
--
ALTER TABLE `email_verifications`
  ADD PRIMARY KEY (`id`),
  ADD KEY `verification_user_time` (`user_id`,`created_at`,`id`),
  ADD KEY `verification_email_time` (`email`,`created_at`);

--
-- Indices de la tabla `favorites`
--
ALTER TABLE `favorites`
  ADD PRIMARY KEY (`user_id`,`content_id`),
  ADD KEY `content_id` (`content_id`);

--
-- Indices de la tabla `likes`
--
ALTER TABLE `likes`
  ADD PRIMARY KEY (`user_id`,`post_id`),
  ADD KEY `post_id` (`post_id`);

--
-- Indices de la tabla `moods`
--
ALTER TABLE `moods`
  ADD PRIMARY KEY (`id`),
  ADD KEY `user_id` (`user_id`);

--
-- Indices de la tabla `notifications`
--
ALTER TABLE `notifications`
  ADD PRIMARY KEY (`id`),
  ADD KEY `user_id` (`user_id`);

--
-- Indices de la tabla `password_resets`
--
ALTER TABLE `password_resets`
  ADD PRIMARY KEY (`token_hash`),
  ADD KEY `user_id` (`user_id`);

--
-- Indices de la tabla `posts`
--
ALTER TABLE `posts`
  ADD PRIMARY KEY (`id`),
  ADD KEY `user_id` (`user_id`);

--
-- Indices de la tabla `questionnaires`
--
ALTER TABLE `questionnaires`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `recipient_id` (`recipient_id`),
  ADD KEY `questionnaire_owner` (`user_id`,`state`,`version_id`),
  ADD KEY `version_id` (`version_id`);

--
-- Indices de la tabla `questionnaire_assignments`
--
ALTER TABLE `questionnaire_assignments`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `active_student_id` (`active_student_id`),
  ADD KEY `professional_id` (`professional_id`,`ended_at`),
  ADD KEY `student_id` (`student_id`);

--
-- Indices de la tabla `questionnaire_consents`
--
ALTER TABLE `questionnaire_consents`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `submission_id` (`submission_id`,`active_assignment_id`),
  ADD UNIQUE KEY `submission_id_2` (`submission_id`,`active_scope`),
  ADD KEY `assignment_id` (`assignment_id`);

--
-- Indices de la tabla `questionnaire_recipients`
--
ALTER TABLE `questionnaire_recipients`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `version_id` (`version_id`,`student_id`),
  ADD KEY `student_id` (`student_id`);

--
-- Indices de la tabla `questionnaire_reviews`
--
ALTER TABLE `questionnaire_reviews`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `consent_id` (`consent_id`),
  ADD KEY `reviewer_id` (`reviewer_id`);

--
-- Indices de la tabla `questionnaire_versions`
--
ALTER TABLE `questionnaire_versions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `family_id` (`family_id`,`version`),
  ADD KEY `validated_by` (`validated_by`),
  ADD KEY `questionnaire_creator` (`created_by`,`state`),
  ADD KEY `target_student_id` (`target_student_id`);

--
-- Indices de la tabla `reports`
--
ALTER TABLE `reports`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `post_id` (`post_id`,`user_id`),
  ADD KEY `user_id` (`user_id`);

--
-- Indices de la tabla `sessions`
--
ALTER TABLE `sessions`
  ADD PRIMARY KEY (`token_hash`),
  ADD KEY `user_id` (`user_id`);

--
-- Indices de la tabla `session_notes`
--
ALTER TABLE `session_notes`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `appointment_id` (`appointment_id`);

--
-- Indices de la tabla `slots`
--
ALTER TABLE `slots`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `professional_id` (`professional_id`,`starts_at`);

--
-- Indices de la tabla `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`),
  ADD UNIQUE KEY `verification_token_hash` (`verification_token_hash`);

--
-- AUTO_INCREMENT de las tablas volcadas
--

--
-- AUTO_INCREMENT de la tabla `audit_log`
--
ALTER TABLE `audit_log`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- Restricciones para tablas volcadas
--

--
-- Filtros para la tabla `account_email_changes`
--
ALTER TABLE `account_email_changes`
  ADD CONSTRAINT `account_email_changes_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Filtros para la tabla `account_profiles`
--
ALTER TABLE `account_profiles`
  ADD CONSTRAINT `account_profiles_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Filtros para la tabla `activity_completions`
--
ALTER TABLE `activity_completions`
  ADD CONSTRAINT `activity_completions_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`);

--
-- Filtros para la tabla `appointments`
--
ALTER TABLE `appointments`
  ADD CONSTRAINT `appointments_ibfk_1` FOREIGN KEY (`slot_id`) REFERENCES `slots` (`id`),
  ADD CONSTRAINT `appointments_ibfk_2` FOREIGN KEY (`student_id`) REFERENCES `users` (`id`);

--
-- Filtros para la tabla `audit_log`
--
ALTER TABLE `audit_log`
  ADD CONSTRAINT `audit_log_ibfk_1` FOREIGN KEY (`actor_id`) REFERENCES `users` (`id`);

--
-- Filtros para la tabla `comments`
--
ALTER TABLE `comments`
  ADD CONSTRAINT `comments_ibfk_1` FOREIGN KEY (`post_id`) REFERENCES `posts` (`id`),
  ADD CONSTRAINT `comments_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`);

--
-- Filtros para la tabla `content`
--
ALTER TABLE `content`
  ADD CONSTRAINT `content_ibfk_1` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`);

--
-- Filtros para la tabla `email_verifications`
--
ALTER TABLE `email_verifications`
  ADD CONSTRAINT `fk_email_verifications_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Filtros para la tabla `favorites`
--
ALTER TABLE `favorites`
  ADD CONSTRAINT `favorites_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  ADD CONSTRAINT `favorites_ibfk_2` FOREIGN KEY (`content_id`) REFERENCES `content` (`id`) ON DELETE CASCADE;

--
-- Filtros para la tabla `likes`
--
ALTER TABLE `likes`
  ADD CONSTRAINT `likes_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  ADD CONSTRAINT `likes_ibfk_2` FOREIGN KEY (`post_id`) REFERENCES `posts` (`id`);

--
-- Filtros para la tabla `moods`
--
ALTER TABLE `moods`
  ADD CONSTRAINT `moods_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`);

--
-- Filtros para la tabla `notifications`
--
ALTER TABLE `notifications`
  ADD CONSTRAINT `notifications_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`);

--
-- Filtros para la tabla `password_resets`
--
ALTER TABLE `password_resets`
  ADD CONSTRAINT `password_resets_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Filtros para la tabla `posts`
--
ALTER TABLE `posts`
  ADD CONSTRAINT `posts_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`);

--
-- Filtros para la tabla `questionnaires`
--
ALTER TABLE `questionnaires`
  ADD CONSTRAINT `questionnaires_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  ADD CONSTRAINT `questionnaires_ibfk_2` FOREIGN KEY (`version_id`) REFERENCES `questionnaire_versions` (`id`),
  ADD CONSTRAINT `questionnaires_ibfk_3` FOREIGN KEY (`recipient_id`) REFERENCES `questionnaire_recipients` (`id`);

--
-- Filtros para la tabla `questionnaire_assignments`
--
ALTER TABLE `questionnaire_assignments`
  ADD CONSTRAINT `questionnaire_assignments_ibfk_1` FOREIGN KEY (`student_id`) REFERENCES `users` (`id`),
  ADD CONSTRAINT `questionnaire_assignments_ibfk_2` FOREIGN KEY (`professional_id`) REFERENCES `users` (`id`);

--
-- Filtros para la tabla `questionnaire_consents`
--
ALTER TABLE `questionnaire_consents`
  ADD CONSTRAINT `questionnaire_consents_ibfk_1` FOREIGN KEY (`submission_id`) REFERENCES `questionnaires` (`id`),
  ADD CONSTRAINT `questionnaire_consents_ibfk_2` FOREIGN KEY (`assignment_id`) REFERENCES `questionnaire_assignments` (`id`);

--
-- Filtros para la tabla `questionnaire_recipients`
--
ALTER TABLE `questionnaire_recipients`
  ADD CONSTRAINT `questionnaire_recipients_ibfk_1` FOREIGN KEY (`version_id`) REFERENCES `questionnaire_versions` (`id`),
  ADD CONSTRAINT `questionnaire_recipients_ibfk_2` FOREIGN KEY (`student_id`) REFERENCES `users` (`id`);

--
-- Filtros para la tabla `questionnaire_reviews`
--
ALTER TABLE `questionnaire_reviews`
  ADD CONSTRAINT `questionnaire_reviews_ibfk_1` FOREIGN KEY (`consent_id`) REFERENCES `questionnaire_consents` (`id`),
  ADD CONSTRAINT `questionnaire_reviews_ibfk_2` FOREIGN KEY (`reviewer_id`) REFERENCES `users` (`id`);

--
-- Filtros para la tabla `questionnaire_versions`
--
ALTER TABLE `questionnaire_versions`
  ADD CONSTRAINT `questionnaire_versions_ibfk_1` FOREIGN KEY (`validated_by`) REFERENCES `users` (`id`),
  ADD CONSTRAINT `questionnaire_versions_ibfk_2` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`),
  ADD CONSTRAINT `questionnaire_versions_ibfk_3` FOREIGN KEY (`target_student_id`) REFERENCES `users` (`id`);

--
-- Filtros para la tabla `reports`
--
ALTER TABLE `reports`
  ADD CONSTRAINT `reports_ibfk_1` FOREIGN KEY (`post_id`) REFERENCES `posts` (`id`),
  ADD CONSTRAINT `reports_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`);

--
-- Filtros para la tabla `sessions`
--
ALTER TABLE `sessions`
  ADD CONSTRAINT `sessions_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Filtros para la tabla `session_notes`
--
ALTER TABLE `session_notes`
  ADD CONSTRAINT `session_notes_ibfk_1` FOREIGN KEY (`appointment_id`) REFERENCES `appointments` (`id`);

--
-- Filtros para la tabla `slots`
--
ALTER TABLE `slots`
  ADD CONSTRAINT `slots_ibfk_1` FOREIGN KEY (`professional_id`) REFERENCES `users` (`id`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;

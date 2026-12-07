-- MariaDB dump 10.19  Distrib 10.4.32-MariaDB, for Win64 (AMD64)
--
-- Host: localhost    Database: aluna
-- ------------------------------------------------------
-- Server version	10.4.32-MariaDB

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `activity_completions`
--

DROP TABLE IF EXISTS `activity_completions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `activity_completions` (
  `id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `activity` varchar(100) NOT NULL,
  `day` date NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `user_id` (`user_id`,`activity`,`day`),
  CONSTRAINT `activity_completions_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `activity_completions`
--

LOCK TABLES `activity_completions` WRITE;
/*!40000 ALTER TABLE `activity_completions` DISABLE KEYS */;
INSERT INTO `activity_completions` VALUES ('bc478b36-1d0c-4beb-ab94-adc848c6bc34','10000000-0000-4000-8000-000000000004','Caminar','2026-12-03'),('bf82559a-062b-4ef1-a736-1fdeb83f3cbf','10000000-0000-4000-8000-000000000004','Caminar','2026-12-04'),('d5309bbb-f9ee-4a1f-be9f-7c064e6ba743','10000000-0000-4000-8000-000000000004','Pausa de descanso','2026-12-04'),('a62a81ae-0d1b-48f0-8b66-995a8b8331a2','10000000-0000-4000-8000-000000000004','Respirar conscientemente','2026-12-03'),('8abc610f-fa97-413b-b962-70a4cd8c376b','10000000-0000-4000-8000-000000000004','Respirar conscientemente','2026-12-04'),('122101ac-c4c8-451b-ab9c-b44aa504acd8','10000000-0000-4000-8000-000000000004','Tomar agua','2026-12-03'),('0226e7c5-3245-44a3-83de-4ca25f54a99f','10000000-0000-4000-8000-000000000004','Tomar agua','2026-12-04');
/*!40000 ALTER TABLE `activity_completions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `appointments`
--

DROP TABLE IF EXISTS `appointments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `appointments` (
  `id` char(36) NOT NULL,
  `slot_id` char(36) NOT NULL,
  `student_id` char(36) NOT NULL,
  `motive` varchar(500) NOT NULL,
  `status` enum('confirmed','cancelled','completed') NOT NULL DEFAULT 'confirmed',
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `slot_id` (`slot_id`,`status`),
  KEY `student_id` (`student_id`,`status`),
  CONSTRAINT `appointments_ibfk_1` FOREIGN KEY (`slot_id`) REFERENCES `slots` (`id`),
  CONSTRAINT `appointments_ibfk_2` FOREIGN KEY (`student_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `appointments`
--

LOCK TABLES `appointments` WRITE;
/*!40000 ALTER TABLE `appointments` DISABLE KEYS */;
INSERT INTO `appointments` VALUES ('ec1181d8-59ef-4539-95f4-756f99a482ec','9e94b66e-e463-46bd-afe0-0f67801a0b42','10000000-0000-4000-8000-000000000004','salud','confirmed','2026-12-01 21:08:54');
/*!40000 ALTER TABLE `appointments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `audit_log`
--

DROP TABLE IF EXISTS `audit_log`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `audit_log` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `actor_id` char(36) DEFAULT NULL,
  `action` varchar(100) NOT NULL,
  `target_id` char(36) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `actor_id` (`actor_id`),
  CONSTRAINT `audit_log_ibfk_1` FOREIGN KEY (`actor_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=20 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `audit_log`
--

LOCK TABLES `audit_log` WRITE;
/*!40000 ALTER TABLE `audit_log` DISABLE KEYS */;
INSERT INTO `audit_log` VALUES (1,'10000000-0000-4000-8000-000000000001','moderation.published','0a568f39-6922-4548-a621-9a5dee5913c2','2026-12-01 15:02:20'),(2,'10000000-0000-4000-8000-000000000002','content.create','764e97c3-84f9-4804-97e8-7bc23a22673a','2026-12-01 20:25:51'),(3,'10000000-0000-4000-8000-000000000002','content.update','764e97c3-84f9-4804-97e8-7bc23a22673a','2026-12-01 20:42:41'),(4,'10000000-0000-4000-8000-000000000002','content.update','764e97c3-84f9-4804-97e8-7bc23a22673a','2026-12-01 21:07:18'),(5,'10000000-0000-4000-8000-000000000004','appointment.book','ec1181d8-59ef-4539-95f4-756f99a482ec','2026-12-01 21:08:54'),(6,'10000000-0000-4000-8000-000000000004','questionnaire.private.save','4eaf58b3-021f-45e4-ab22-1347a511de16','2026-12-05 14:05:58'),(7,'10000000-0000-4000-8000-000000000004','questionnaire.private.save','4eaf58b3-021f-45e4-ab22-1347a511de16','2026-12-05 14:06:01'),(8,'10000000-0000-4000-8000-000000000004','questionnaire.private.save','4eaf58b3-021f-45e4-ab22-1347a511de16','2026-12-05 14:06:03'),(9,'10000000-0000-4000-8000-000000000004','questionnaire.private.save','4eaf58b3-021f-45e4-ab22-1347a511de16','2026-12-05 14:06:06'),(10,'10000000-0000-4000-8000-000000000004','questionnaire.private.save','4eaf58b3-021f-45e4-ab22-1347a511de16','2026-12-05 14:06:08'),(11,'10000000-0000-4000-8000-000000000004','questionnaire.private.save','4eaf58b3-021f-45e4-ab22-1347a511de16','2026-12-05 14:06:11'),(12,'10000000-0000-4000-8000-000000000004','questionnaire.private.save','4eaf58b3-021f-45e4-ab22-1347a511de16','2026-12-05 14:06:14'),(13,'10000000-0000-4000-8000-000000000004','questionnaire.private.submit','4eaf58b3-021f-45e4-ab22-1347a511de16','2026-12-05 14:06:27'),(14,'10000000-0000-4000-8000-000000000001','questionnaire.private.assignment','10000000-0000-4000-8000-000000000004','2026-12-05 14:11:31'),(15,'10000000-0000-4000-8000-000000000002','questionnaire.private.form.publish','1bbe8fc5-6508-4cd4-938e-4410b0179295','2026-12-05 14:46:41'),(16,'10000000-0000-4000-8000-000000000004','questionnaire.private.save','8a1aa577-80ba-4b25-a719-d9583b791ecc','2026-12-05 14:47:13'),(17,'10000000-0000-4000-8000-000000000004','questionnaire.private.consent','38282314-050d-4015-a6d7-325bc6872e5d','2026-12-05 14:47:35'),(18,'10000000-0000-4000-8000-000000000004','questionnaire.private.submit','8a1aa577-80ba-4b25-a719-d9583b791ecc','2026-12-05 14:47:35'),(19,'10000000-0000-4000-8000-000000000002','questionnaire.private.read','38282314-050d-4015-a6d7-325bc6872e5d','2026-12-05 14:48:02');
/*!40000 ALTER TABLE `audit_log` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `comments`
--

DROP TABLE IF EXISTS `comments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `comments` (
  `id` char(36) NOT NULL,
  `post_id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `body` text NOT NULL,
  `status` enum('pending','published','hidden') NOT NULL DEFAULT 'pending',
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `post_id` (`post_id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `comments_ibfk_1` FOREIGN KEY (`post_id`) REFERENCES `posts` (`id`),
  CONSTRAINT `comments_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `comments`
--

LOCK TABLES `comments` WRITE;
/*!40000 ALTER TABLE `comments` DISABLE KEYS */;
/*!40000 ALTER TABLE `comments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `content`
--

DROP TABLE IF EXISTS `content`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `content` (
  `id` char(36) NOT NULL,
  `kind` enum('story','resource') NOT NULL,
  `title` varchar(180) NOT NULL,
  `category` varchar(80) NOT NULL,
  `body` mediumtext NOT NULL,
  `url` varchar(500) NOT NULL DEFAULT '',
  `published` tinyint(1) NOT NULL DEFAULT 1,
  `created_by` char(36) NOT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `created_by` (`created_by`),
  CONSTRAINT `content_ibfk_1` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `content`
--

LOCK TABLES `content` WRITE;
/*!40000 ALTER TABLE `content` DISABLE KEYS */;
INSERT INTO `content` VALUES ('10000000-0000-4000-8000-000000000071','story','El faro entre la niebla','Para dormir','En una pequeña isla, un faro iluminaba el mar cada noche. Cuando la niebla cubría el horizonte, su luz seguía girando, tranquila y constante. Un viajero encontró refugio junto a la ventana del faro. Escuchó las olas y dejó que sus pensamientos pasaran sin perseguirlos. No tenía que resolver nada aquella noche. Poco a poco, el viento se hizo suave. El viajero cerró los ojos, sabiendo que podía descansar hasta la mañana.','/aluna/audio/faro.mp3',1,'10000000-0000-4000-8000-000000000001','2026-12-01 14:50:46'),('10000000-0000-4000-8000-000000000072','story','Un nuevo amanecer','Autoestima','Una joven caminaba por la orilla del río cuando vio aparecer los primeros rayos del sol. Recordó que cada día tiene un comienzo distinto. No necesitaba hacerlo todo perfecto. Podía avanzar a su ritmo, apreciar las pequeñas cosas y aprender de sus pasos. Se sentó junto al agua y observó cómo la luz cambiaba lentamente. Al regresar a casa, llevó consigo una idea sencilla: hoy podía empezar de nuevo.','/aluna/audio/amanecer.mp3',1,'10000000-0000-4000-8000-000000000001','2026-12-01 14:50:46'),('10000000-0000-4000-8000-000000000073','story','El bosque tranquilo','Ansiedad','En un bosque de árboles altos, un sendero llevaba a un claro silencioso. Allí, las hojas se movían con la brisa y un arroyo recorría las piedras. Una caminante se sentó a escuchar. Respiró a su propio ritmo y observó los colores del paisaje. No había prisa por llegar a ningún sitio. Cuando decidió seguir, guardó el recuerdo de aquel pequeño espacio de tranquilidad.','/aluna/audio/bosque.mp3',1,'10000000-0000-4000-8000-000000000001','2026-12-01 14:50:46'),('10000000-0000-4000-8000-000000000074','story','Cielo de lavanda','Naturaleza','Al caer la tarde, el cielo se tiñó de lavanda sobre un jardín de flores. Un pequeño colibrí encontró una rama donde reposar. Desde allí miró las nubes y escuchó el sonido de las hojas. La noche llegó lentamente, mientras las estrellas aparecían una a una. El jardín quedó en calma. El colibrí recogió sus alas y descansó, esperando la luz del nuevo día.','/aluna/audio/cielo.mp3',1,'10000000-0000-4000-8000-000000000001','2026-12-01 14:50:46'),('764e97c3-84f9-4804-97e8-7bc23a22673a','story','El Nacimiento del Sol y la Luna','Para Dormir','Cuando la tierra estaba en la oscuridad, cuando era siempre de noche, los poderosos que vivían en el cielo se reunieron para crear el sol y que hubiera luz en la tierra.\n\n—Necesitamos luz.\n—¿Cómo haremos? Dímelo tú a ver qué podemos hacer.\n—Una buena luz, por favor, habría que encontrar.\n\nEn una ciudad celeste encendieron una enorme hoguera. Aquel poderoso que quisiera convertirse en el sol debía arrojarse en ella. Había dos que querían hacerlo. Uno era grande, fuerte, hermoso y rico; estaba vestido con ropas de lujo y adornado con piedras preciosas.\n\n—Si yo fuera el sol podrían quedarse con mi oro y mis joyas —decía orgulloso.\n\nEl otro era pequeño, débil, feo y pobre; su piel estaba cubierta de llagas y estaba vestido con su ropa de trabajo.\n\n—Yo no tengo riquezas que ofrecerles, pero les prometo que, como el sol, siempre los calentaré con la fuerza de mi corazón y con mis buenos sentimientos —dijo el pequeño hombre.\n\nCuando llegó la hora de arrojarse a la enorme hoguera, el hombre grande y rico no se atrevió, tuvo miedo y salió corriendo. Entonces, el pequeñito, pero muy valiente, se arrojó a la hoguera sin dudarlo. En ella se quemó y salió de ella convertido en el sol. Cuando el otro lo vio, sintió vergüenza y también se arrojó a la hoguera. En ella se quemó y en el cielo apareció otro sol. Los poderosos estuvieron de acuerdo en que no podían existir dos soles en el cielo, así que decidieron apagar a aquel que había sido creado por el guerrero grande y fuerte. Para hacerlo, tomaron un conejo por las patas y con mucha fuerza lo lanzaron contra él. Su brillo disminuyó de inmediato y quedó convertido en la luna. Por eso, hasta la fecha, se puede ver reflejada en la luna la figura del conejo que acabó con su luz.','http://localhost:3000/api/story-audio/9e1f2028-073e-4de6-bd93-74ebfd72f659.mp3',1,'10000000-0000-4000-8000-000000000002','2026-12-01 20:25:51');
/*!40000 ALTER TABLE `content` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `email_verifications`
--

DROP TABLE IF EXISTS `email_verifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `email_verifications` (
  `id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `email` varchar(190) NOT NULL,
  `code_hash` char(64) NOT NULL,
  `expires_at` datetime(3) NOT NULL,
  `attempts` tinyint(3) unsigned NOT NULL DEFAULT 0,
  `sent_at` datetime DEFAULT NULL,
  `consumed_at` datetime DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  KEY `verification_user_time` (`user_id`,`created_at`,`id`),
  KEY `verification_email_time` (`email`,`created_at`),
  CONSTRAINT `email_verifications_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `CONSTRAINT_1` CHECK (`attempts` <= 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `email_verifications`
--

LOCK TABLES `email_verifications` WRITE;
/*!40000 ALTER TABLE `email_verifications` DISABLE KEYS */;
/*!40000 ALTER TABLE `email_verifications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `favorites`
--

DROP TABLE IF EXISTS `favorites`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `favorites` (
  `user_id` char(36) NOT NULL,
  `content_id` char(36) NOT NULL,
  PRIMARY KEY (`user_id`,`content_id`),
  KEY `content_id` (`content_id`),
  CONSTRAINT `favorites_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `favorites_ibfk_2` FOREIGN KEY (`content_id`) REFERENCES `content` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `favorites`
--

LOCK TABLES `favorites` WRITE;
/*!40000 ALTER TABLE `favorites` DISABLE KEYS */;
/*!40000 ALTER TABLE `favorites` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `likes`
--

DROP TABLE IF EXISTS `likes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `likes` (
  `user_id` char(36) NOT NULL,
  `post_id` char(36) NOT NULL,
  PRIMARY KEY (`user_id`,`post_id`),
  KEY `post_id` (`post_id`),
  CONSTRAINT `likes_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `likes_ibfk_2` FOREIGN KEY (`post_id`) REFERENCES `posts` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `likes`
--

LOCK TABLES `likes` WRITE;
/*!40000 ALTER TABLE `likes` DISABLE KEYS */;
INSERT INTO `likes` VALUES ('10000000-0000-4000-8000-000000000004','c8a0e42e-0adb-4b98-9e13-5ba123004944');
/*!40000 ALTER TABLE `likes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `moods`
--

DROP TABLE IF EXISTS `moods`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `moods` (
  `id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `mood` tinyint(4) NOT NULL,
  `note` text NOT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `moods_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `CONSTRAINT_1` CHECK (`mood` between 1 and 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `moods`
--

LOCK TABLES `moods` WRITE;
/*!40000 ALTER TABLE `moods` DISABLE KEYS */;
INSERT INTO `moods` VALUES ('09397e5e-f676-43f9-9ce7-5dc8d99c742d','10000000-0000-4000-8000-000000000004',1,'hggh','2026-12-01 16:48:50'),('2261ebb2-84cc-46cf-a3ec-bd393e93f2db','10000000-0000-4000-8000-000000000004',1,'hello\n','2026-12-02 23:23:18'),('40cc9e56-c6e6-41c9-8327-07c0cbe1961c','10000000-0000-4000-8000-000000000004',1,'','2026-12-01 15:35:01'),('5ee6153d-0032-4869-8ab9-af4a0ba52955','10000000-0000-4000-8000-000000000004',4,'','2026-12-05 00:15:01'),('a86a0d3c-f8fe-4453-87e8-3388fd3f46d5','10000000-0000-4000-8000-000000000004',1,'hggh','2026-12-01 16:07:35'),('a931fdb2-425f-4c06-a3cc-287194767f1d','10000000-0000-4000-8000-000000000004',4,'','2026-12-02 23:23:08'),('bc0065cc-183b-472c-9f51-cd27caf44a91','10000000-0000-4000-8000-000000000004',1,'d','2026-12-01 15:57:20'),('bc2d9e1a-8f78-4f0b-a556-fb2a19f993b4','10000000-0000-4000-8000-000000000004',1,'dhjfadjs','2026-12-04 23:30:53'),('cfa31f8d-fa0d-4c55-8eee-a71e0414ebf5','10000000-0000-4000-8000-000000000004',1,'hghg','2026-12-01 15:56:07');
/*!40000 ALTER TABLE `moods` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `notifications`
--

DROP TABLE IF EXISTS `notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `notifications` (
  `id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `message` varchar(500) NOT NULL,
  `is_read` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `notifications_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notifications`
--

LOCK TABLES `notifications` WRITE;
/*!40000 ALTER TABLE `notifications` DISABLE KEYS */;
INSERT INTO `notifications` VALUES ('11075b54-fa62-48ea-a028-5d4eca42ae55','10000000-0000-4000-8000-000000000002','Tienes una nueva cita reservada.',0,'2026-12-01 21:08:54'),('25f3b0e2-6709-4136-af3e-b1e5ecdf5549','10000000-0000-4000-8000-000000000004','Tienes un formulario nuevo en Cuestionarios.',0,'2026-12-05 14:46:41'),('bfea27c8-6f84-4776-8c6e-aa3e67de8312','10000000-0000-4000-8000-000000000004','Tu cita fue confirmada.',0,'2026-12-01 21:08:54'),('d693a081-3305-42d6-9169-9a0cc146fff9','10000000-0000-4000-8000-000000000002','Un estudiante respondió uno de tus formularios.',0,'2026-12-05 14:47:35');
/*!40000 ALTER TABLE `notifications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `password_resets`
--

DROP TABLE IF EXISTS `password_resets`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `password_resets` (
  `token_hash` char(64) NOT NULL,
  `user_id` char(36) NOT NULL,
  `expires_at` datetime NOT NULL,
  PRIMARY KEY (`token_hash`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `password_resets_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `password_resets`
--

LOCK TABLES `password_resets` WRITE;
/*!40000 ALTER TABLE `password_resets` DISABLE KEYS */;
/*!40000 ALTER TABLE `password_resets` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `posts`
--

DROP TABLE IF EXISTS `posts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `posts` (
  `id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `category` varchar(60) NOT NULL,
  `body` text NOT NULL,
  `status` enum('pending','published','hidden') NOT NULL DEFAULT 'pending',
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `posts_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `posts`
--

LOCK TABLES `posts` WRITE;
/*!40000 ALTER TABLE `posts` DISABLE KEYS */;
INSERT INTO `posts` VALUES ('0a568f39-6922-4548-a621-9a5dee5913c2','10000000-0000-4000-8000-000000000004','Logros','Quisera apoyo para mejorar mi depresion','published','2026-12-01 15:01:22'),('0ed77085-6815-4a30-bb07-88f9bf921c1d','10000000-0000-4000-8000-000000000004','Logros','sgrtgb','pending','2026-12-01 22:37:52'),('1957ae30-906a-46f3-953d-cfac0812934c','10000000-0000-4000-8000-000000000004','Apoyo','hyht','pending','2026-12-01 16:14:28'),('418ae182-c90c-4287-994d-2c40b4aa552b','10000000-0000-4000-8000-000000000004','Apoyo','hap','pending','2026-12-01 16:50:57'),('9234cd18-ba62-4aa3-b5a6-b1b55460aee5','10000000-0000-4000-8000-000000000004','Apoyo','hkhjkdfkjkjdf','pending','2026-12-01 17:02:52'),('9b23a80c-ceae-4a06-a7f0-ec563a69bdef','10000000-0000-4000-8000-000000000004','Apoyo','holiiiiiiiiiiiiiiiiiiiiiii','pending','2026-12-01 16:49:47'),('c8a0e42e-0adb-4b98-9e13-5ba123004944','10000000-0000-4000-8000-000000000004','Apoyo','huiuhsfhu','pending','2026-12-01 15:35:28'),('d1de82ac-c577-4df0-ab13-25a0c0ed9ebd','10000000-0000-4000-8000-000000000004','Logros','dbcjfjbfjfvjcv','pending','2026-12-01 22:37:59'),('dfff38c1-4bc1-4494-a845-412f1ee0300a','10000000-0000-4000-8000-000000000004','Apoyo','tryrh','pending','2026-12-01 16:14:53'),('f9bb0f25-b27a-4561-af08-0b5039bcf2fc','10000000-0000-4000-8000-000000000004','Apoyo','rtr','pending','2026-12-01 16:36:27');
/*!40000 ALTER TABLE `posts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `questionnaire_assignments`
--

DROP TABLE IF EXISTS `questionnaire_assignments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `questionnaire_assignments` (
  `id` char(36) NOT NULL,
  `student_id` char(36) NOT NULL,
  `professional_id` char(36) NOT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `ended_at` datetime DEFAULT NULL,
  `active_student_id` char(36) GENERATED ALWAYS AS (if(`ended_at` is null,`student_id`,NULL)) STORED,
  PRIMARY KEY (`id`),
  UNIQUE KEY `active_student_id` (`active_student_id`),
  KEY `professional_id` (`professional_id`,`ended_at`),
  KEY `student_id` (`student_id`),
  CONSTRAINT `questionnaire_assignments_ibfk_1` FOREIGN KEY (`student_id`) REFERENCES `users` (`id`),
  CONSTRAINT `questionnaire_assignments_ibfk_2` FOREIGN KEY (`professional_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `questionnaire_assignments`
--

LOCK TABLES `questionnaire_assignments` WRITE;
/*!40000 ALTER TABLE `questionnaire_assignments` DISABLE KEYS */;
INSERT INTO `questionnaire_assignments` VALUES ('4d3db1fd-84f8-4b65-a0da-c48c221fac42','10000000-0000-4000-8000-000000000004','10000000-0000-4000-8000-000000000002','2026-12-05 14:11:31',NULL,'10000000-0000-4000-8000-000000000004');
/*!40000 ALTER TABLE `questionnaire_assignments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `questionnaire_consents`
--

DROP TABLE IF EXISTS `questionnaire_consents`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `questionnaire_consents` (
  `id` char(36) NOT NULL,
  `submission_id` char(36) NOT NULL,
  `assignment_id` char(36) DEFAULT NULL,
  `policy_version` varchar(40) NOT NULL,
  `granted_at` datetime NOT NULL DEFAULT current_timestamp(),
  `revoked_at` datetime DEFAULT NULL,
  `active_assignment_id` char(36) GENERATED ALWAYS AS (if(`revoked_at` is null,`assignment_id`,NULL)) STORED,
  `scope` enum('assignment','team','creator') NOT NULL DEFAULT 'assignment',
  `active_scope` varchar(12) GENERATED ALWAYS AS (if(`revoked_at` is null and `scope` <> 'assignment',`scope`,NULL)) STORED,
  PRIMARY KEY (`id`),
  UNIQUE KEY `submission_id` (`submission_id`,`active_assignment_id`),
  UNIQUE KEY `submission_id_2` (`submission_id`,`active_scope`),
  KEY `assignment_id` (`assignment_id`),
  CONSTRAINT `questionnaire_consents_ibfk_1` FOREIGN KEY (`submission_id`) REFERENCES `questionnaires` (`id`),
  CONSTRAINT `questionnaire_consents_ibfk_2` FOREIGN KEY (`assignment_id`) REFERENCES `questionnaire_assignments` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `questionnaire_consents`
--

LOCK TABLES `questionnaire_consents` WRITE;
/*!40000 ALTER TABLE `questionnaire_consents` DISABLE KEYS */;
INSERT INTO `questionnaire_consents` VALUES ('38282314-050d-4015-a6d7-325bc6872e5d','8a1aa577-80ba-4b25-a719-d9583b791ecc',NULL,'questionnaire-sharing-v2','2026-12-05 14:47:35',NULL,NULL,'creator','creator');
/*!40000 ALTER TABLE `questionnaire_consents` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `questionnaire_recipients`
--

DROP TABLE IF EXISTS `questionnaire_recipients`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `questionnaire_recipients` (
  `id` char(36) NOT NULL,
  `version_id` char(36) NOT NULL,
  `student_id` char(36) NOT NULL,
  `assigned_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `version_id` (`version_id`,`student_id`),
  KEY `student_id` (`student_id`),
  CONSTRAINT `questionnaire_recipients_ibfk_1` FOREIGN KEY (`version_id`) REFERENCES `questionnaire_versions` (`id`),
  CONSTRAINT `questionnaire_recipients_ibfk_2` FOREIGN KEY (`student_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `questionnaire_recipients`
--

LOCK TABLES `questionnaire_recipients` WRITE;
/*!40000 ALTER TABLE `questionnaire_recipients` DISABLE KEYS */;
INSERT INTO `questionnaire_recipients` VALUES ('d995aa93-ea39-4b71-b6a9-d306a8756818','1bbe8fc5-6508-4cd4-938e-4410b0179295','10000000-0000-4000-8000-000000000004','2026-12-05 14:46:41');
/*!40000 ALTER TABLE `questionnaire_recipients` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `questionnaire_reviews`
--

DROP TABLE IF EXISTS `questionnaire_reviews`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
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
  `reviewer_id` char(36) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `consent_id` (`consent_id`),
  KEY `reviewer_id` (`reviewer_id`),
  CONSTRAINT `questionnaire_reviews_ibfk_1` FOREIGN KEY (`consent_id`) REFERENCES `questionnaire_consents` (`id`),
  CONSTRAINT `questionnaire_reviews_ibfk_2` FOREIGN KEY (`reviewer_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `questionnaire_reviews`
--

LOCK TABLES `questionnaire_reviews` WRITE;
/*!40000 ALTER TABLE `questionnaire_reviews` DISABLE KEYS */;
/*!40000 ALTER TABLE `questionnaire_reviews` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `questionnaire_versions`
--

DROP TABLE IF EXISTS `questionnaire_versions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `questionnaire_versions` (
  `id` char(36) NOT NULL,
  `family_id` char(36) NOT NULL,
  `version` int(10) unsigned NOT NULL,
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
  `deadline` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `family_id` (`family_id`,`version`),
  KEY `validated_by` (`validated_by`),
  KEY `questionnaire_creator` (`created_by`,`state`),
  KEY `target_student_id` (`target_student_id`),
  CONSTRAINT `questionnaire_versions_ibfk_1` FOREIGN KEY (`validated_by`) REFERENCES `users` (`id`),
  CONSTRAINT `questionnaire_versions_ibfk_2` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`),
  CONSTRAINT `questionnaire_versions_ibfk_3` FOREIGN KEY (`target_student_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `questionnaire_versions`
--

LOCK TABLES `questionnaire_versions` WRITE;
/*!40000 ALTER TABLE `questionnaire_versions` DISABLE KEYS */;
INSERT INTO `questionnaire_versions` VALUES ('00000000-0000-4000-8000-000000000018','00000000-0000-4000-8000-000000000018',1,'Cuestionario de bienestar','Reflexiona sobre tu bienestar emocional. Este cuestionario no genera un diagnóstico.','Bienestar emocional','[{\"text\":\"En las últimas dos semanas, ¿con qué frecuencia te has sentido sin ánimo?\",\"options\":[\"Nunca\",\"Algunas veces\",\"Frecuentemente\",\"Siempre\"]},{\"text\":\"¿Con qué frecuencia te cuesta controlar la preocupación?\",\"options\":[\"Nunca\",\"Algunas veces\",\"Frecuentemente\",\"Siempre\"]},{\"text\":\"¿Has tenido dificultad para concentrarte en tus actividades académicas?\",\"options\":[\"Nunca\",\"Algunas veces\",\"Frecuentemente\",\"Siempre\"]},{\"text\":\"¿Sientes que cuentas con alguien cuando necesitas hablar?\",\"options\":[\"Nunca\",\"Algunas veces\",\"Frecuentemente\",\"Siempre\"]},{\"text\":\"¿Tu descanso ha sido reparador durante la última semana?\",\"options\":[\"Nunca\",\"Algunas veces\",\"Frecuentemente\",\"Siempre\"]},{\"text\":\"¿Has podido disfrutar de las actividades que normalmente te agradan?\",\"options\":[\"Nunca\",\"Algunas veces\",\"Frecuentemente\",\"Siempre\"]},{\"text\":\"¿Te has sentido con energía suficiente para tus actividades cotidianas?\",\"options\":[\"Nunca\",\"Algunas veces\",\"Frecuentemente\",\"Siempre\"]},{\"text\":\"¿Sientes que puedes pedir ayuda cuando la necesitas?\",\"options\":[\"Nunca\",\"Algunas veces\",\"Frecuentemente\",\"Siempre\"]}]','published',NULL,'2026-12-05 09:02:44',NULL,NULL,NULL,NULL),('1bbe8fc5-6508-4cd4-938e-4410b0179295','1bbe8fc5-6508-4cd4-938e-4410b0179295',1,'botella','te gat','Formulario profesional','[{\"text\":\"te gusta\",\"required\":true,\"type\":\"boolean\"},{\"text\":\"o no\",\"required\":true,\"type\":\"boolean\"}]','published',NULL,'2026-12-05 14:46:41','10000000-0000-4000-8000-000000000002','individual','10000000-0000-4000-8000-000000000004','2026-12-06 15:48:00');
/*!40000 ALTER TABLE `questionnaire_versions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `questionnaires`
--

DROP TABLE IF EXISTS `questionnaires`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `questionnaires` (
  `id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `answers` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`answers`)),
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `version_id` char(36) DEFAULT NULL,
  `state` enum('draft','submitted') NOT NULL DEFAULT 'submitted',
  `submitted_at` datetime DEFAULT NULL,
  `revision` int(10) unsigned NOT NULL DEFAULT 0,
  `recipient_id` char(36) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `recipient_id` (`recipient_id`),
  KEY `questionnaire_owner` (`user_id`,`state`,`version_id`),
  KEY `version_id` (`version_id`),
  CONSTRAINT `questionnaires_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `questionnaires_ibfk_2` FOREIGN KEY (`version_id`) REFERENCES `questionnaire_versions` (`id`),
  CONSTRAINT `questionnaires_ibfk_3` FOREIGN KEY (`recipient_id`) REFERENCES `questionnaire_recipients` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `questionnaires`
--

LOCK TABLES `questionnaires` WRITE;
/*!40000 ALTER TABLE `questionnaires` DISABLE KEYS */;
INSERT INTO `questionnaires` VALUES ('4eaf58b3-021f-45e4-ab22-1347a511de16','10000000-0000-4000-8000-000000000004','[0,1,0,2,3,1,3,0]','2026-12-05 14:05:31','00000000-0000-4000-8000-000000000018','submitted','2026-12-05 14:06:27',8,NULL),('60c9798b-5d67-47b0-9f97-d84c8f081732','10000000-0000-4000-8000-000000000004','[1,1,0,1,1,0,0,2]','2026-12-01 21:10:31',NULL,'submitted',NULL,0,NULL),('8a1aa577-80ba-4b25-a719-d9583b791ecc','10000000-0000-4000-8000-000000000004','[true,true]','2026-12-05 14:47:09','1bbe8fc5-6508-4cd4-938e-4410b0179295','submitted','2026-12-05 14:47:35',2,'d995aa93-ea39-4b71-b6a9-d306a8756818'),('d5a04c2e-f530-4b20-854f-bf8e619bba61','10000000-0000-4000-8000-000000000004','[1,1,0,1,1,0,0,2]','2026-12-01 21:10:34',NULL,'submitted',NULL,0,NULL);
/*!40000 ALTER TABLE `questionnaires` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `reports`
--

DROP TABLE IF EXISTS `reports`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `reports` (
  `id` char(36) NOT NULL,
  `post_id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `reason` varchar(500) NOT NULL,
  `resolved` tinyint(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `post_id` (`post_id`,`user_id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `reports_ibfk_1` FOREIGN KEY (`post_id`) REFERENCES `posts` (`id`),
  CONSTRAINT `reports_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `reports`
--

LOCK TABLES `reports` WRITE;
/*!40000 ALTER TABLE `reports` DISABLE KEYS */;
/*!40000 ALTER TABLE `reports` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `session_notes`
--

DROP TABLE IF EXISTS `session_notes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `session_notes` (
  `id` char(36) NOT NULL,
  `appointment_id` char(36) NOT NULL,
  `notes` text NOT NULL,
  `next_steps` text NOT NULL,
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `appointment_id` (`appointment_id`),
  CONSTRAINT `session_notes_ibfk_1` FOREIGN KEY (`appointment_id`) REFERENCES `appointments` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `session_notes`
--

LOCK TABLES `session_notes` WRITE;
/*!40000 ALTER TABLE `session_notes` DISABLE KEYS */;
/*!40000 ALTER TABLE `session_notes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sessions`
--

DROP TABLE IF EXISTS `sessions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `sessions` (
  `token_hash` char(64) NOT NULL,
  `user_id` char(36) NOT NULL,
  `expires_at` datetime NOT NULL,
  PRIMARY KEY (`token_hash`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `sessions_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sessions`
--

LOCK TABLES `sessions` WRITE;
/*!40000 ALTER TABLE `sessions` DISABLE KEYS */;
/*!40000 ALTER TABLE `sessions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `slots`
--

DROP TABLE IF EXISTS `slots`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `slots` (
  `id` char(36) NOT NULL,
  `professional_id` char(36) NOT NULL,
  `starts_at` datetime NOT NULL,
  `ends_at` datetime NOT NULL,
  `modality` enum('Videollamada','Presencial') NOT NULL,
  `location` varchar(500) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  UNIQUE KEY `professional_id` (`professional_id`,`starts_at`),
  CONSTRAINT `slots_ibfk_1` FOREIGN KEY (`professional_id`) REFERENCES `users` (`id`),
  CONSTRAINT `CONSTRAINT_1` CHECK (`ends_at` > `starts_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `slots`
--

LOCK TABLES `slots` WRITE;
/*!40000 ALTER TABLE `slots` DISABLE KEYS */;
INSERT INTO `slots` VALUES ('02b3feda-be01-46d2-813f-d955fbefc620','10000000-0000-4000-8000-000000000002','2026-12-02 15:00:00','2026-12-02 16:00:00','Presencial',''),('9e94b66e-e463-46bd-afe0-0f67801a0b42','10000000-0000-4000-8000-000000000002','2026-12-02 13:00:00','2026-12-02 14:00:00','Presencial','');
/*!40000 ALTER TABLE `slots` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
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
  `verification_token_expires_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `verification_token_hash` (`verification_token_hash`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES ('10000000-0000-4000-8000-000000000001','Administrador ALUNA','admin@aluna.test','1f0a2213901462ba675831a334c3226f:1df7622056eb2535a693e9cfad5d97317898761783746a0a4e2b990e119a8f9cfd0b306ba5fc91d0be7e2df34af1e161695a276c23e737f8fbbd7dcc6f98a92d','admin',1,NULL,'','','','','2026-12-01 09:20:38','','',NULL,NULL,NULL,'legacy',NULL,NULL,NULL),('10000000-0000-4000-8000-000000000002','Profesional Demo 1','profesional1@aluna.test','9460b661d279b2e4327f41eadb8abaf0:062e3bbb8920db0f9d10e1bb4b476708587e28af194b6291f4817992364535e8a3a69ae1afd93e9faa5a599dd08bc4ef9e891f9ecbd2890eaae3f5a6f4169f6a','professional',1,NULL,'','','Psicología educativa','','2026-12-01 09:20:38','','',NULL,NULL,NULL,'legacy',NULL,NULL,NULL),('10000000-0000-4000-8000-000000000003','Profesional Demo 2','profesional2@aluna.test','2c8c38748e0ea346fc4ab7a029443093:bbe45c1ebda2216be91679b3e57dae0d54522c2104f6b40cbe71327c2fd6daa9af4fadb91de49003d0077bb919abc0eaaeb457febaaa189a3314a8c3dcc471c9','professional',1,NULL,'','','Orientación psicológica','','2026-12-01 09:20:38','','',NULL,NULL,NULL,'legacy',NULL,NULL,NULL),('10000000-0000-4000-8000-000000000004','Estudiante Demo 1','estudiante1@aluna.test','25a457dcf0e6a0dddaafb55adea9483d:505cd1200e5dacc753df6de0a5718cdb7ad38739833a60a21bd9c3f62a5790c393c555d73e1a65458244bec13a5f11ac03999375042c4788c8dd93f9314d874f','student',1,NULL,'','Ingeniería Informática','','','2026-12-01 09:20:38','','',NULL,NULL,NULL,'legacy',NULL,NULL,NULL),('10000000-0000-4000-8000-000000000005','Estudiante Demo 2','estudiante2@aluna.test','c598f4e698f824939d21f2a814dca9d1:cf1f18bb81251b74cb718eb13cfb22177b021895c353bbe35c6221e446d673348c3e5fab8cd8617fc8851f76a22fe0197921b1e602dac35648f63f3bc39b7a7c','student',1,NULL,'','Ingeniería Informática','','','2026-12-01 09:20:38','','',NULL,NULL,NULL,'legacy',NULL,NULL,NULL);
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-05 11:00:23

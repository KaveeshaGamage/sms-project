-- MySQL dump 10.13  Distrib 8.0.45, for Linux (x86_64)
--
-- Host: localhost    Database: student_db
-- ------------------------------------------------------
-- Server version	8.0.45

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `student_courses`
--

DROP TABLE IF EXISTS `student_courses`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `student_courses` (
  `id` int NOT NULL AUTO_INCREMENT,
  `student_id` int NOT NULL,
  `course_id` int NOT NULL,
  `course_code` varchar(50) NOT NULL,
  `course_name` varchar(255) NOT NULL,
  `credits` int DEFAULT NULL,
  `semester` int DEFAULT NULL,
  `enrollment_year` year DEFAULT NULL,
  `enrollment_date` date DEFAULT NULL,
  `status` enum('enrolled','completed','dropped') DEFAULT 'enrolled',
  `grade` varchar(5) DEFAULT NULL,
  `score` decimal(5,2) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_enrollment` (`student_id`,`course_id`,`semester`,`enrollment_year`),
  KEY `idx_student` (`student_id`),
  KEY `idx_course` (`course_id`),
  KEY `idx_status` (`status`),
  CONSTRAINT `student_courses_ibfk_1` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=17 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `student_courses`
--

LOCK TABLES `student_courses` WRITE;
/*!40000 ALTER TABLE `student_courses` DISABLE KEYS */;
INSERT INTO `student_courses` VALUES (1,1,1,'CS101','Introduction to Computer Science',3,2,2024,'2026-03-05','enrolled',NULL,NULL,'2026-03-05 08:20:53','2026-03-05 08:20:53'),(2,4,1,'CS101','Introduction to Computer Science',3,2,2024,'2026-03-05','enrolled',NULL,NULL,'2026-03-05 08:24:58','2026-03-05 08:24:58'),(3,2,1,'CS101','Introduction to Computer Science',3,3,2024,'2026-03-05','enrolled',NULL,NULL,'2026-03-05 08:29:16','2026-03-05 08:29:16'),(4,2,2,'CS201','Data Structures and Algorithms',4,3,2024,'2026-03-05','completed',NULL,NULL,'2026-03-05 08:29:24','2026-03-05 08:37:45'),(5,2,3,'MATH101','Calculus I',3,3,2024,'2026-03-05','enrolled',NULL,NULL,'2026-03-05 08:29:30','2026-03-05 08:29:30'),(6,15,1,'CS101','Introduction to Computer Science',3,2,2024,'2026-03-05','enrolled',NULL,NULL,'2026-03-05 09:41:57','2026-03-05 09:41:57'),(7,15,3,'MATH101','Calculus I',3,2,2024,'2026-03-05','enrolled',NULL,NULL,'2026-03-05 09:42:06','2026-03-05 09:42:06'),(10,17,2,'CS201','Data Structures and Algorithms',4,2,2024,'2026-03-05','enrolled',NULL,NULL,'2026-03-05 10:04:53','2026-03-05 10:04:53'),(14,16,2,'CS201','Data Structures and Algorithms',4,2,2026,'2026-03-19','enrolled',NULL,NULL,'2026-03-05 10:08:49','2026-03-05 10:08:49'),(15,18,13,'CS101','Introduction to Computer Science',3,2,2026,'2026-03-05','enrolled',NULL,NULL,'2026-03-05 10:16:09','2026-03-05 10:16:09'),(16,18,11,'CS201','Data Structures and Algorithms',4,2,2026,'2026-03-05','enrolled',NULL,NULL,'2026-03-05 10:16:09','2026-03-05 10:16:09');
/*!40000 ALTER TABLE `student_courses` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-03-05 10:25:48

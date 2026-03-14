// shared/database/setup.js
// Run: node shared/database/setup.js
// Compatible with MySQL 5.7+, safe to re-run multiple times
require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const mysql = require('mysql2/promise');

async function setup() {
  let connection;

  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || 'Kaveesha@11',
      multipleStatements: false
    });

    console.log('🔧 Setting up KDU SMS database...');

    // 1. Create & select database
    await connection.query('CREATE DATABASE IF NOT EXISTS kdu_sms');
    await connection.query('USE kdu_sms');
    console.log('  ✔ Database kdu_sms ready');

    // 2. Create tables
    await connection.query(`
      CREATE TABLE IF NOT EXISTS admins (
        id          INT AUTO_INCREMENT PRIMARY KEY,
        name        VARCHAR(100)  NOT NULL,
        email       VARCHAR(150)  UNIQUE NOT NULL,
        password    VARCHAR(255)  NOT NULL,
        role        ENUM('super_admin','admin','staff') DEFAULT 'admin',
        is_active   BOOLEAN       DEFAULT TRUE,
        created_at  TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
        updated_at  TIMESTAMP     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    console.log('  ✔ Table: admins');

    await connection.query(`
      CREATE TABLE IF NOT EXISTS courses (
        id               INT AUTO_INCREMENT PRIMARY KEY,
        course_id        VARCHAR(50)  UNIQUE NOT NULL,
        name             VARCHAR(200) NOT NULL,
        description      TEXT,
        department       VARCHAR(100),
        category         VARCHAR(100),
        credits          INT          DEFAULT 3,
        lecturer         VARCHAR(150),
        course_days      VARCHAR(100),
        course_time      VARCHAR(50),
        venue            VARCHAR(100),
        status           ENUM('active','inactive','archived') DEFAULT 'active',
        max_participants INT          DEFAULT 50,
        created_at       TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
        updated_at       TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    console.log('  ✔ Table: courses');

    await connection.query(`
      CREATE TABLE IF NOT EXISTS students (
        id              INT AUTO_INCREMENT PRIMARY KEY,
        student_id      VARCHAR(50)   UNIQUE NOT NULL,
        first_name      VARCHAR(100)  NOT NULL,
        last_name       VARCHAR(100)  NOT NULL,
        date_of_birth   DATE,
        gender          ENUM('male','female','other'),
        nationality     VARCHAR(100),
        email           VARCHAR(150)  UNIQUE NOT NULL,
        phone           VARCHAR(30),
        address         TEXT,
        zip_code        VARCHAR(20),
        city            VARCHAR(100),
        faculty         VARCHAR(100),
        department      VARCHAR(100),
        semester        INT           DEFAULT 1,
        enrollment_year YEAR,
        enrollment_date DATE,
        previous_gpa    DECIMAL(4,2)  DEFAULT 0.00,
        status          ENUM('active','inactive','on-leave','graduated') DEFAULT 'active',
        created_at      TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
        updated_at      TIMESTAMP     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    console.log('  ✔ Table: students');

    await connection.query(`
      CREATE TABLE IF NOT EXISTS student_courses (
        id              INT AUTO_INCREMENT PRIMARY KEY,
        student_id      INT  NOT NULL,
        course_id       INT  NOT NULL,
        semester        INT,
        enrollment_date DATE,
        status          ENUM('enrolled','completed','dropped','failed') DEFAULT 'enrolled',
        grade           DECIMAL(4,2),
        created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
        FOREIGN KEY (course_id)  REFERENCES courses(id)  ON DELETE RESTRICT,
        UNIQUE KEY unique_enrollment (student_id, course_id, semester)
      )
    `);
    console.log('  ✔ Table: student_courses');

    await connection.query(`
      CREATE TABLE IF NOT EXISTS activity_logs (
        id          INT AUTO_INCREMENT PRIMARY KEY,
        action      VARCHAR(100) NOT NULL,
        entity_type ENUM('student','course','admin') NOT NULL,
        entity_id   INT,
        entity_name VARCHAR(200),
        performed_by INT,
        details     TEXT,
        created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('  ✔ Table: activity_logs');

    // 3. Add indexes safely (skip if already exists)
    const indexes = [
      ['students',        'idx_stu_dept',   'department'],
      ['students',        'idx_stu_status', 'status'],
      ['courses',         'idx_crs_dept',   'department'],
      ['student_courses', 'idx_sc_student', 'student_id'],
      ['student_courses', 'idx_sc_course',  'course_id'],
    ];
    for (const [table, idxName, col] of indexes) {
      try {
        await connection.query(`ALTER TABLE \`${table}\` ADD INDEX \`${idxName}\` (\`${col}\`)`);
      } catch (e) {
        if (e.code !== 'ER_DUP_KEYNAME') throw e;
      }
    }
    console.log('  ✔ Indexes ready');

    // 4. Seed data
    await connection.query(`
      INSERT IGNORE INTO admins (name, email, password, role) VALUES
      ('Super Admin', 'admin@kdu.edu.lk',
       '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewWJE8ZjqEF1Tve.', 'super_admin'),
      ('Staff Admin',  'staff@kdu.edu.lk',
       '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewWJE8ZjqEF1Tve.', 'staff')
    `);
    console.log('  ✔ Seed: admins');

    await connection.query(`
      INSERT IGNORE INTO courses
        (course_id, name, description, department, category, credits, lecturer, course_days, course_time, venue, status)
      VALUES
        ('CS101','Introduction to Programming','Fundamentals of programming using Python','Department of Computing','Computer Science',3,'Dr. Perera','Monday, Wednesday','09:00 - 11:00','Lab 01','active'),
        ('CS201','Data Structures & Algorithms','Advanced data structures and algorithm design','Department of Computing','Computer Science',4,'Prof. Silva','Tuesday, Thursday','13:00 - 15:00','Hall A','active'),
        ('CS301','Database Management Systems','Relational and NoSQL databases','Department of Computing','Computer Science',3,'Dr. Fernando','Monday, Friday','10:00 - 12:00','Lab 02','active'),
        ('CS401','Software Engineering','Software development lifecycle and methodologies','Department of Computing','Software Engineering',4,'Prof. Jayawardena','Wednesday, Friday','14:00 - 16:00','Hall B','active'),
        ('CS501','Artificial Intelligence','Introduction to AI and machine learning','Department of Computing','Computer Science',3,'Dr. Rathnayake','Tuesday, Thursday','09:00 - 11:00','Hall C','active'),
        ('ENG101','Engineering Mathematics','Calculus, linear algebra and differential equations','Department of Engineering','Mathematics',4,'Prof. Wickramasinghe','Monday, Wednesday, Friday','08:00 - 09:00','Hall D','active'),
        ('ENG201','Circuit Theory','Fundamentals of electrical circuits','Department of Engineering','Electrical Engineering',3,'Dr. Bandara','Tuesday, Thursday','11:00 - 13:00','Lab 03','active'),
        ('MGT101','Business Management','Principles of management and leadership','Department of Management','Business',3,'Dr. Wijesinghe','Monday, Wednesday','15:00 - 17:00','Hall E','active')
    `);
    console.log('  ✔ Seed: courses');

    await connection.query(`
      INSERT IGNORE INTO students
        (student_id, first_name, last_name, date_of_birth, gender, nationality,
         email, phone, address, zip_code, city, faculty, department,
         semester, enrollment_year, enrollment_date, previous_gpa, status)
      VALUES
        ('D/CS/24/0001','Kamal','Perera','2002-05-15','male','Sri Lankan','kamal.perera@kdu.edu.lk','0771234567','123 Main St','10100','Colombo','Faculty of Computing','Department of Computing',2,2024,'2024-01-15',3.50,'active'),
        ('D/CS/24/0002','Nimal','Silva','2001-08-22','male','Sri Lankan','nimal.silva@kdu.edu.lk','0772345678','456 Park Ave','10200','Kandy','Faculty of Computing','Department of Computing',3,2024,'2024-01-15',3.20,'active'),
        ('D/CS/23/0003','Sumudu','Fernando','2000-12-10','female','Sri Lankan','sumudu.fernando@kdu.edu.lk','0773456789','789 Lake Rd','10300','Galle','Faculty of Computing','Department of Computing',4,2023,'2023-09-01',3.75,'active'),
        ('D/ENG/24/0001','Dilshan','Jayawardena','2002-03-18','male','Sri Lankan','dilshan.j@kdu.edu.lk','0774567890','321 River St','10400','Matara','Faculty of Engineering','Department of Engineering',2,2024,'2024-01-15',3.10,'active'),
        ('D/MGT/23/0001','Asha','Wickramasinghe','2001-07-25','female','Sri Lankan','asha.w@kdu.edu.lk','0775678901','654 Hill Rd','10500','Negombo','Faculty of Management','Department of Management',3,2023,'2023-09-01',3.60,'active')
    `);
    console.log('  ✔ Seed: students');

    await connection.query(`
      INSERT IGNORE INTO student_courses (student_id, course_id, semester, enrollment_date, status) VALUES
      (1,1,2,'2024-01-15','enrolled'),
      (1,2,2,'2024-01-15','enrolled'),
      (1,3,2,'2024-01-15','enrolled'),
      (2,1,3,'2024-01-15','enrolled'),
      (2,3,3,'2024-01-15','enrolled'),
      (3,2,4,'2023-09-01','enrolled'),
      (3,4,4,'2023-09-01','enrolled'),
      (4,6,2,'2024-01-15','enrolled'),
      (4,7,2,'2024-01-15','enrolled'),
      (5,8,3,'2023-09-01','enrolled')
    `);
    console.log('  ✔ Seed: enrollments');

    console.log('\n🎉 Database setup complete!');
    console.log('──────────────────────────────');
    console.log('📧 Login:    admin@kdu.edu.lk');
    console.log('🔑 Password: Admin@123');
    console.log('──────────────────────────────\n');

  } catch (err) {
    console.error('\n❌ Setup failed:', err.message);
    console.error('   Code:', err.code);
    console.error('\n💡 Common fixes:');
    console.error('   • Wrong password  → check DB_PASSWORD in .env');
    console.error('   • MySQL not running → start MySQL service');
    console.error('   • Wrong host/port  → check DB_HOST / DB_PORT in .env');
    process.exit(1);
  } finally {
    if (connection) await connection.end();
    process.exit(0);
  }
  
}

setup();
const mysql = require('mysql2/promise');

async function setupTestDatabase() {
  console.log('í´§ Setting up student test database...');
  
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'mysql-student-test',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'test_user',
    password: process.env.DB_PASSWORD || 'test_password',
    multipleStatements: true
  });

  try {
    const dbName = process.env.DB_NAME || 'student_test_db';
    
    console.log('í³ Creating database...');
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
    
    console.log('í³ Using database...');
    await connection.query(`USE \`${dbName}\``);
    
    // Create users table
    console.log('í³ Creating users table...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        name VARCHAR(255) NOT NULL,
        role ENUM('admin', 'lecturer', 'staff') DEFAULT 'admin',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    
    // Create students table
    console.log('í³ Creating students table...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS students (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT UNIQUE,
        student_id VARCHAR(50) UNIQUE NOT NULL,
        department VARCHAR(100),
        enrollment_date DATE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);
    
    // Create a local courses table for test purposes
    console.log('í³ Creating courses table (local for testing)...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS courses (
        id INT AUTO_INCREMENT PRIMARY KEY,
        code VARCHAR(50) UNIQUE NOT NULL,
        name VARCHAR(255) NOT NULL,
        credits INT DEFAULT 3,
        department VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    
    // Create enrollments table
    console.log('í³ Creating enrollments table...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS enrollments (
        id INT AUTO_INCREMENT PRIMARY KEY,
        student_id INT,
        course_id INT,
        enrollment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        status ENUM('active', 'completed', 'dropped') DEFAULT 'active',
        grade VARCHAR(2),
        FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
        FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
        UNIQUE KEY unique_enrollment (student_id, course_id)
      )
    `);
    
    // Create activity_logs table
    console.log('í³ Creating activity_logs table...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS activity_logs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT,
        action_type ENUM('student','course','payment','system','report','search') NOT NULL,
        description TEXT,
        link VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_user_id (user_id),
        INDEX idx_action_type (action_type),
        INDEX idx_created_at (created_at),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
      )
    `);
    
    // Insert test users
    console.log('í³ Inserting test users...');
    await connection.query(`
      INSERT IGNORE INTO users (email, password, name, role) VALUES 
      ('admin@test.com', '$2b$10$SuL3QjfGM.A.D5C46DmZ5OZWjoeXf8xIfp8Txa8Xe2YHVnSVOUeMy', 'Admin User', 'admin'),
      ('teacher@test.com', '$2b$10$SuL3QjfGM.A.D5C46DmZ5OZWjoeXf8xIfp8Txa8Xe2YHVnSVOUeMy', 'Teacher User', 'lecturer'),
      ('student1@test.com', '$2b$10$SuL3QjfGM.A.D5C46DmZ5OZWjoeXf8xIfp8Txa8Xe2YHVnSVOUeMy', 'John Student', 'staff'),
      ('student2@test.com', '$2b$10$SuL3QjfGM.A.D5C46DmZ5OZWjoeXf8xIfp8Txa8Xe2YHVnSVOUeMy', 'Jane Student', 'staff')
    `);
    
    // Insert students
    console.log('í³ Inserting test students...');
    await connection.query(`
      INSERT IGNORE INTO students (user_id, student_id, department, enrollment_date) VALUES
      (3, 'S001', 'Computer Science', '2025-09-01'),
      (4, 'S002', 'Mathematics', '2025-09-01')
    `);
    
    // Insert test courses
    console.log('í³ Inserting test courses...');
    await connection.query(`
      INSERT IGNORE INTO courses (code, name, credits, department) VALUES
      ('CS101', 'Introduction to Programming', 3, 'Computer Science'),
      ('CS201', 'Data Structures', 3, 'Computer Science'),
      ('MATH101', 'Calculus I', 4, 'Mathematics'),
      ('ENG101', 'English Composition', 3, 'English')
    `);
    
    // Insert enrollments
    console.log('í³ Inserting test enrollments...');
    await connection.query(`
      INSERT IGNORE INTO enrollments (student_id, course_id, status) VALUES
      (1, 1, 'active'),
      (1, 2, 'active'),
      (2, 3, 'active'),
      (2, 4, 'active')
    `);
    
    // Insert activity logs
    console.log('í³ Inserting activity logs...');
    await connection.query(`
      INSERT INTO activity_logs (user_id, action_type, description, created_at) VALUES
      (1, 'system', 'User logged in', NOW()),
      (3, 'student', 'Viewed profile', NOW()),
      (4, 'student', 'Updated information', NOW()),
      (3, 'course', 'Enrolled in course', NOW())
    `);
    
    // Verify
    const [users] = await connection.query('SELECT COUNT(*) as count FROM users');
    const [students] = await connection.query('SELECT COUNT(*) as count FROM students');
    const [courses] = await connection.query('SELECT COUNT(*) as count FROM courses');
    const [enrollments] = await connection.query('SELECT COUNT(*) as count FROM enrollments');
    const [logs] = await connection.query('SELECT COUNT(*) as count FROM activity_logs');
    
    console.log(`âœ… Student test database setup completed!`);
    console.log(`í³Š Users: ${users[0].count}, Students: ${students[0].count}, Courses: ${courses[0].count}, Enrollments: ${enrollments[0].count}, Activity Logs: ${logs[0].count}`);
    
  } catch (error) {
    console.error('âŒ Error setting up test database:', error);
    throw error;
  } finally {
    await connection.end();
  }
}

if (require.main === module) {
  setupTestDatabase()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = setupTestDatabase;

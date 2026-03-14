const mysql = require('mysql2/promise');

async function setupTestDatabase() {
  console.log('🔧 Setting up course test database...');
  
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'mysql-course-test',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'test_user',
    password: process.env.DB_PASSWORD || 'test_password',
    multipleStatements: true
  });

  try {
    const dbName = process.env.DB_NAME || 'course_test_db';
    
    console.log('📁 Creating database...');
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
    
    console.log('📁 Using database...');
    await connection.query(`USE \`${dbName}\``);
    
    // Create users table
    console.log('📁 Creating users table...');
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
    
    // Create courses table
    console.log('📁 Creating courses table...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS courses (
        id INT AUTO_INCREMENT PRIMARY KEY,
        code VARCHAR(50) UNIQUE NOT NULL,
        name VARCHAR(255) NOT NULL,
        credits INT DEFAULT 3,
        department VARCHAR(100),
        teacher_id INT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE SET NULL
      )
    `);
    
    // Create activity_logs table
    console.log('📁 Creating activity_logs table...');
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
    
    // Insert test data
    console.log('📁 Inserting test data...');
    await connection.query(`
      INSERT IGNORE INTO users (email, password, name, role) VALUES 
      ('admin@test.com', '$2b$10$SuL3QjfGM.A.D5C46DmZ5OZWjoeXf8xIfp8Txa8Xe2YHVnSVOUeMy', 'Admin User', 'admin'),
      ('teacher@test.com', '$2b$10$SuL3QjfGM.A.D5C46DmZ5OZWjoeXf8xIfp8Txa8Xe2YHVnSVOUeMy', 'Teacher User', 'lecturer'),
      ('student@test.com', '$2b$10$SuL3QjfGM.A.D5C46DmZ5OZWjoeXf8xIfp8Txa8Xe2YHVnSVOUeMy', 'Student User', 'staff')
    `);
    
    await connection.query(`
      INSERT IGNORE INTO courses (code, name, credits, department, teacher_id) VALUES
      ('CS101', 'Introduction to Programming', 3, 'Computer Science', 2),
      ('CS201', 'Data Structures', 3, 'Computer Science', 2),
      ('MATH101', 'Calculus I', 4, 'Mathematics', NULL),
      ('ENG101', 'English Composition', 3, 'English', NULL)
    `);
    
    await connection.query(`
      INSERT INTO activity_logs (user_id, action_type, description, created_at) VALUES
      (1, 'system', 'User logged in', NOW()),
      (1, 'course', 'Viewed course list', NOW()),
      (2, 'course', 'Created new course', NOW()),
      (3, 'course', 'Enrolled in course', NOW())
    `);
    
    // Verify
    const [users] = await connection.query('SELECT COUNT(*) as count FROM users');
    const [courses] = await connection.query('SELECT COUNT(*) as count FROM courses');
    const [logs] = await connection.query('SELECT COUNT(*) as count FROM activity_logs');
    
    console.log(`✅ Course test database setup completed!`);
    console.log(`📊 Users: ${users[0].count}, Courses: ${courses[0].count}, Activity Logs: ${logs[0].count}`);
    
  } catch (error) {
    console.error('❌ Error setting up test database:', error);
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
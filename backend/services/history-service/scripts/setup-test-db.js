// /backend/services/history-service/scripts/setup-test-db.js
const mysql = require('mysql2/promise');

async function setupTestDatabase() {
  console.log('🔧 Setting up history test database...');
  
  // Create connection without prepared statements for setup
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'mysql-history-test',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'test_user',
    password: process.env.DB_PASSWORD || 'test_password',
    multipleStatements: true // Allow multiple SQL statements
  });

  try {
    const dbName = process.env.DB_NAME || 'history_test_db';
    
    // IMPORTANT: Use query() not execute() for DDL and schema changes
    console.log(`📁 Creating database ${dbName}...`);
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
    
    // Use query() for USE statement
    console.log(`📁 Using database ${dbName}...`);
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
    
    // Insert sample activity logs
    await connection.query(`
      INSERT INTO activity_logs (user_id, action_type, description, created_at) VALUES
      (1, 'system', 'User logged in', NOW()),
      (1, 'course', 'Viewed course list', NOW()),
      (1, 'report', 'Generated report', NOW()),
      (2, 'student', 'Viewed student details', NOW()),
      (3, 'payment', 'Processed payment', NOW())
    `);
    
    console.log('✅ History test database setup completed successfully!');
    
    // Verify the setup
    const [users] = await connection.query('SELECT COUNT(*) as count FROM users');
    const [logs] = await connection.query('SELECT COUNT(*) as count FROM activity_logs');
    console.log(`📊 Users: ${users[0].count}, Activity Logs: ${logs[0].count}`);
    
  } catch (error) {
    console.error('❌ Error setting up test database:', error);
    throw error;
  } finally {
    await connection.end();
  }
}

// Run if called directly
if (require.main === module) {
  setupTestDatabase()
    .then(() => {
      console.log('✨ Setup complete');
      process.exit(0);
    })
    .catch(error => {
      console.error('💥 Setup failed:', error);
      process.exit(1);
    });
}

module.exports = setupTestDatabase;
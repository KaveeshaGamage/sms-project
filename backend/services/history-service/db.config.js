// backend/services/history-service/db.config.js
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'Kaveesha@11',
  database: 'history_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Test database connection
const testConnection = async () => {
  try {
    const connection = await pool.getConnection();
    console.log('✅ History Database connected successfully');
    
    // Create tables if they don't exist
    await createTables(connection);
    
    connection.release();
  } catch (error) {
    console.error('❌ History Database connection failed:', error.message);
  }
};

// Create necessary tables
const createTables = async (connection) => {
  try {
    // Create course_history table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS course_history (
        id INT PRIMARY KEY AUTO_INCREMENT,
        student_id INT NOT NULL,
        student_name VARCHAR(255),
        student_email VARCHAR(255),
        course_id INT,
        course_code VARCHAR(50),
        course_name VARCHAR(255),
        credits INT,
        semester VARCHAR(50),
        enrollment_year INT,
        enrollment_date DATE,
        status ENUM('enrolled', 'completed', 'dropped', 'current') DEFAULT 'enrolled',
        grade VARCHAR(5),
        score DECIMAL(5,2),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_student (student_id),
        INDEX idx_course (course_code),
        INDEX idx_status (status)
      )
    `);
    
    console.log('✅ History tables created/verified');
  } catch (error) {
    console.error('❌ Error creating tables:', error);
  }
};

testConnection();

module.exports = pool;
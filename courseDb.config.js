// backend/services/student-service/courseDb.config.js
const mysql = require('mysql2');

// Use environment variables with Docker defaults
const pool = mysql.createPool({
  host: process.env.COURSE_DB_HOST || 'mysql-course',  // Service name in Docker
  user: process.env.COURSE_DB_USER || 'root',
  password: process.env.COURSE_DB_PASSWORD || 'Kaveesha@11', // Use your password
  database: process.env.COURSE_DB_NAME || 'course_db',
  port: process.env.COURSE_DB_PORT || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Test the connection
pool.getConnection((err, connection) => {
  if (err) {
    console.error('❌ Student-service failed to connect to course_db:', err.message);
    console.error('   Attempted connection with:');
    console.error('   Host:', process.env.COURSE_DB_HOST || 'mysql-course');
    console.error('   User:', process.env.COURSE_DB_USER || 'root');
    console.error('   Database:', process.env.COURSE_DB_NAME || 'course_db');
  } else {
    console.log('✅ Student-service connected to course_db');
    console.log('📚 Connected to database:', connection.config.database);
    console.log('   Host:', connection.config.host);
    connection.release();
  }
});

module.exports = pool.promise();
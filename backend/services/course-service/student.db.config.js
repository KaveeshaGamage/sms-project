const mysql = require('mysql2');

const studentPool = mysql.createPool({
  host: process.env.COURSE_DB_HOST || 'mysql-student',
  user: process.env.COURSE_DB_USER || 'root',
  password: process.env.COURSE_DB_PASSWORD || 'Kaveesha@11',
  database: process.env.COURSE_DB_NAME || 'student_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

console.log('📚 Student database pool created with config:', {
  host: process.env.COURSE_DB_HOST || 'mysql-student',
  user: process.env.COURSE_DB_USER || 'root',
  database: process.env.COURSE_DB_NAME || 'student_db'
});

module.exports = studentPool.promise();
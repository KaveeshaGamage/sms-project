const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'mysql-course',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'course_user',
  password: process.env.DB_PASSWORD || 'course_password',
  database: process.env.DB_NAME || 'course_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

module.exports = pool;
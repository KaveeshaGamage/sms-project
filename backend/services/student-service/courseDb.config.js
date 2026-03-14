// backend/services/student-service/courseDb.config.js
const mysql = require('mysql2');
const net = require('net');

// Log all environment variables at startup
console.log('🔍 ALL ENVIRONMENT VARIABLES:');
console.log('   COURSE_DB_HOST:    ', process.env.COURSE_DB_HOST);
console.log('   COURSE_DB_USER:    ', process.env.COURSE_DB_USER);
console.log('   COURSE_DB_PASSWORD:', process.env.COURSE_DB_PASSWORD ? '***SET***' : 'NOT SET');
console.log('   COURSE_DB_NAME:    ', process.env.COURSE_DB_NAME);
console.log('   COURSE_DB_PORT:    ', process.env.COURSE_DB_PORT);
console.log('   NODE_ENV:          ', process.env.NODE_ENV);

// Check if there's a .env file loaded
console.log('🔍 Checking for .env file:');
try {
  const fs = require('fs');
  if (fs.existsSync('/usr/src/app/.env')) {
    console.log('   .env file EXISTS in container');
    console.log('   .env content:');
    const envContent = fs.readFileSync('/usr/src/app/.env', 'utf8');
    console.log(envContent.split('\n').map(line => `      ${line}`).join('\n'));
  } else {
    console.log('   No .env file found in container');
  }
} catch (err) {
  console.log('   Error checking .env file:', err.message);
}

// Create config object
const config = {
  host: process.env.COURSE_DB_HOST,
  user: process.env.COURSE_DB_USER,
  password: process.env.COURSE_DB_PASSWORD,
  database: process.env.COURSE_DB_NAME,
  port: parseInt(process.env.COURSE_DB_PORT) || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

console.log('🔍 Connection config being used:', config);

// Test TCP connection first
console.log('🔍 Testing TCP connection to', config.host + ':' + config.port);
const socket = net.createConnection(config.port, config.host, () => {
  console.log('✅ TCP connection successful to', config.host + ':' + config.port);
  socket.end();
});
socket.on('error', (err) => {
  console.error('❌ TCP connection failed:', err.message);
});

// Create pool
const pool = mysql.createPool(config);

// Test the connection
pool.getConnection((err, connection) => {
  if (err) {
    console.error('❌ MySQL connection failed:', err.message);
    console.error('   Error code:', err.code);
    console.error('   Error errno:', err.errno);
    console.error('   Error syscall:', err.syscall);
    console.error('   Error address:', err.address);
    console.error('   Error port:', err.port);
  } else {
    console.log('✅ MySQL connection successful');
    console.log('   Connected to:', connection.config.host + ':' + connection.config.port);
    console.log('   Database:', connection.config.database);
    connection.release();
  }
});

module.exports = pool.promise();
const express = require('express');
const router = express.Router();
const mysql = require('mysql2/promise');
const auditLogger = require('../utils/auditLogger');

// Connection to course_db using environment variables with fallback to Kaveesha@11
const coursePool = mysql.createPool({
  host: process.env.COURSE_DB_HOST || 'mysql-course-test',
  user: process.env.COURSE_DB_USER || 'root',
  password: process.env.COURSE_DB_PASSWORD || 'Kaveesha@11',
  database: process.env.COURSE_DB_NAME || 'course_test_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Get all courses (proxy to course service)
router.get('/api/courses', async (req, res) => {
  try {
    console.log('í³š Fetching courses from course_db...');
    const [rows] = await coursePool.query('SELECT * FROM courses');
    console.log(`âœ… Found ${rows.length} courses`);
    res.json({ success: true, courses: rows });
  } catch (error) {
    console.error('âŒ Error fetching courses:', error.message);
    res.status(500).json({ success: false, message: 'Failed to fetch courses' });
  }
});

// Get course by ID
router.get('/api/courses/:id', async (req, res) => {
  try {
    const [rows] = await coursePool.query('SELECT * FROM courses WHERE id = ?', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }
    res.json({ success: true, course: rows[0] });
  } catch (error) {
    console.error('âŒ Error fetching course:', error.message);
    res.status(500).json({ success: false, message: 'Failed to fetch course' });
  }
});

// Get students (example endpoint)
router.get('/api/students', async (req, res) => {
  try {
    // This would use your student DB connection
    res.json({ success: true, message: 'Students endpoint working' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch students' });
  }
});

module.exports = router;

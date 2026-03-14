const express = require('express');
const router = express.Router();
const mysql = require('mysql2/promise');

// Direct database connection
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'mysql-course-test',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'test_user',
  password: process.env.DB_PASSWORD || 'test_password',
  database: process.env.DB_NAME || 'course_test_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Get all courses
router.get('/api/courses', async (req, res) => {
  try {
    console.log('📚 Fetching all courses');
    // Changed from 'db' to 'pool'
    const [courses] = await pool.query('SELECT * FROM courses ORDER BY id');
    
    res.json({ 
      success: true, 
      courses: courses.map(c => ({
        id: c.id,
        name: c.name,
        code: c.code,
        department: c.department,
        credits: c.credits,
        participants: 0,
        createdAt: c.created_at,
        updatedAt: c.updated_at
      }))
    });
  } catch (error) {
    console.error('❌ Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to fetch courses' });
  }
});

// Get course by ID
router.get('/api/courses/:id', async (req, res) => {
  try {
    // Changed from 'db' to 'pool'
    const [courses] = await pool.query('SELECT * FROM courses WHERE id = ?', [req.params.id]);
    
    if (courses.length === 0) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }
    
    const c = courses[0];
    res.json({ 
      success: true, 
      course: {
        id: c.id,
        name: c.name,
        code: c.code,
        department: c.department,
        credits: c.credits,
        participants: 0,
        createdAt: c.created_at,
        updatedAt: c.updated_at
      }
    });
  } catch (error) {
    console.error('❌ Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to fetch course' });
  }
});

// Health check
router.get('/health', (req, res) => {
  res.json({ status: 'OK', service: 'course-service' });
});

module.exports = router;
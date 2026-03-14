const express = require('express');
const router = express.Router();
const Student = require('../models/Student');
const StudentCourse = require('../models/StudentCourse');
const mysql = require('mysql2');

// Database connection pool
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'mysql-student',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'Kaveesha@11',
  database: process.env.DB_NAME || 'student_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
}).promise();

// ==================== ROOT ROUTE - GET ALL STUDENTS ====================
router.get('/', async (req, res) => {
  try {
    console.log('📝 GET /api/students called');
    const students = await Student.findAll();
    res.json({
      success: true,
      data: { students },
      students: students
    });
  } catch (error) {
    console.error('Error fetching students:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch students'
    });
  }
});

  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'Kaveesha@11',
  database: process.env.DB_NAME || 'student_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
}).promise();

// Direct connection to course_db
const coursePool = mysql.createPool({
  host: 'mysql-course',
  user: 'root',
  password: 'Kaveesha@11',
  database: 'course_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
}).promise();

// Sync student to history
router.post('/:id/sync-to-history', async (req, res) => {
  try {
    console.log("🔄 Syncing student " + req.params.id + " to history service...");
    
    const token = req.headers.authorization?.split(' ')[1];
    const result = await Student.syncStudentToHistory(req.params.id, token);
    
    res.json({
      success: true,
      message: "Synced " + result.synced + " courses for student " + result.student,
      data: result
    });
  } catch (error) {
    console.error('Error syncing student to history:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to sync student to history: ' + error.message
    });
  }
});

// Get student with courses
router.get('/:id', async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }
    const courses = await Student.findCourses(req.params.id);
    res.json({ success: true, student: { ...student, courses } });
  } catch (error) {
    console.error('Error fetching student:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch student' });
  }
});

// Get available courses
router.get('/courses/available', async (req, res) => {
  try {
    const [courses] = await coursePool.execute(
      'SELECT id, course_id, name, credits, department, lecturer FROM courses WHERE status = "active" ORDER BY department, course_id'
    );
    
    const formattedCourses = courses.map(course => ({
      id: course.id,
      courseId: course.course_id,
      name: course.name,
      credits: course.credits,
      department: course.department,
      lecturer: course.lecturer
    }));
    
    res.json({ success: true, courses: formattedCourses });
  } catch (error) {
    console.error('Error fetching courses:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch courses', courses: [] });
  }
});

module.exports = router;

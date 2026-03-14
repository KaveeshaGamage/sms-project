// backend/services/student-service/routes/students.js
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

// Get student by ID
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

// Sync student to history
router.post('/:id/sync-to-history', async (req, res) => {
  try {
    console.log(🔄 Syncing student  to history service...);
    const token = req.headers.authorization?.split(' ')[1];
    const result = await Student.syncStudentToHistory(req.params.id, token);
    res.json({
      success: true,
      message: Synced  courses for student ,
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

// Add course enrollment
router.post('/:id/courses', async (req, res) => {
  try {
    const studentId = req.params.id;
    const { courseId, semester, enrollmentYear } = req.body;
    const token = req.headers.authorization?.split(' ')[1];
    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }
    const [course] = await coursePool.execute('SELECT * FROM courses WHERE id = ?', [courseId]);
    if (!course[0]) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }
    await StudentCourse.addCourse({
      studentId,
      courseId: course[0].id,
      courseCode: course[0].course_id,
      courseName: course[0].name,
      credits: course[0].credits,
      semester,
      enrollmentYear: enrollmentYear || new Date().getFullYear(),
      enrollmentDate: new Date().toISOString().split('T')[0],
      studentName: ${student.first_name} .trim(),
      studentEmail: student.email,
      token: token
    });
    res.json({ success: true, message: 'Course enrolled successfully' });
  } catch (error) {
    console.error('Error enrolling course:', error);
    res.status(500).json({ success: false, message: error.message || 'Failed to enroll course' });
  }
});

// Update course status
router.put('/:studentId/courses/:courseId', async (req, res) => {
  try {
    const { studentId, courseId } = req.params;
    const { status, grade, score } = req.body;
    const token = req.headers.authorization?.split(' ')[1];
    const updated = await StudentCourse.updateCourseStatus(studentId, courseId, status, grade, score, { token });
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Enrollment not found' });
    }
    res.json({ success: true, message: Course status updated to  });
  } catch (error) {
    console.error('Error updating course status:', error);
    res.status(500).json({ success: false, message: 'Failed to update course status' });
  }
});

module.exports = router;
// Add this to your students.js file - STATISTICS ENDPOINT
router.get('/statistics', async (req, res) => {
  try {
    console.log('📊 Fetching student statistics');
    
    // Get total students
    const [totalRows] = await pool.execute('SELECT COUNT(*) as total FROM students');
    
    // Get students by department
    const [deptRows] = await pool.execute(
      SELECT 
        department,
        COUNT(*) as count
      FROM students
      WHERE department IS NOT NULL
      GROUP BY department
    );
    
    // Get students by status
    const [statusRows] = await pool.execute(
      SELECT 
        status,
        COUNT(*) as count
      FROM students
      GROUP BY status
    );
    
    // Get enrollment statistics
    const [enrollmentRows] = await pool.execute(
      SELECT 
        COUNT(DISTINCT student_id) as students_with_courses,
        COUNT(*) as total_enrollments,
        SUM(CASE WHEN status = 'enrolled' THEN 1 ELSE 0 END) as active_enrollments,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_courses,
        SUM(CASE WHEN status = 'dropped' THEN 1 ELSE 0 END) as dropped_courses
      FROM student_courses
    );
    
    // Format the response to match frontend expectations
    const byDepartment = {};
    deptRows.forEach(dept => {
      byDepartment[dept.department] = {
        total: dept.count,
        active: 0,
        inactive: 0,
        onLeave: 0,
        graduated: 0
      };
    });
    
    const byStatus = {};
    statusRows.forEach(status => {
      byStatus[status.status] = status.count;
    });
    
    res.json({
      success: true,
      data: {
        total: totalRows[0].total,
        byDepartment: byDepartment,
        byStatus: byStatus,
        enrollments: {
          studentsWithCourses: enrollmentRows[0].students_with_courses || 0,
          total: enrollmentRows[0].total_enrollments || 0,
          active: enrollmentRows[0].active_enrollments || 0,
          completed: enrollmentRows[0].completed_courses || 0,
          dropped: enrollmentRows[0].dropped_courses || 0
        }
      }
    });
  } catch (error) {
    console.error('Error fetching statistics:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch statistics',
      error: error.message
    });
  }
});

// backend/services/history-service/routes/history.js
const express = require('express');
const router = express.Router();
const pool = require('../db.config');
const { authenticateToken } = require('../middleware/auth');

// ==================== ENROLLMENT ROUTES (PREFIX: /) ====================

// GET /student/:studentId - Get all courses for a student (for frontend)
router.get('/student/:studentId', authenticateToken, async (req, res) => {
  try {
    const { studentId } = req.params;
    console.log(`📚 Fetching course history for student ID: ${studentId}`);
    console.log('👤 Authenticated user:', req.user?.email);

    const [rows] = await pool.execute(
      `SELECT 
        id,
        course_code,
        course_name,
        credits,
        semester,
        enrollment_year,
        enrollment_date,
        status,
        grade,
        score
      FROM course_history 
      WHERE student_id = ?
      ORDER BY 
        CASE status
          WHEN 'enrolled' THEN 1
          WHEN 'completed' THEN 2
          WHEN 'dropped' THEN 3
          ELSE 4
        END,
        enrollment_year DESC,
        enrollment_date DESC`,
      [studentId]
    );
    
    console.log(`✅ Found ${rows.length} courses for student ${studentId}`);

    const formattedCourses = rows.map(course => ({
      id: course.id,
      course_code: course.course_code,
      course_name: course.course_name,
      credits: course.credits,
      semester: course.semester ? `Semester ${course.semester}` : null,
      enrollment_year: course.enrollment_year,
      enrollment_date: course.enrollment_date,
      status: course.status,
      grade: course.grade,
      score: course.score
    }));

    const stats = {
      total_courses: rows.length,
      completed_courses: rows.filter(c => c.status === 'completed').length,
      current_courses: rows.filter(c => c.status === 'enrolled').length,
      dropped_courses: rows.filter(c => c.status === 'dropped').length,
      total_credits: rows.reduce((sum, c) => sum + (c.credits || 0), 0)
    };

    res.json({
      success: true,
      data: {
        history: formattedCourses,
        statistics: stats
      }
    });

  } catch (error) {
    console.error('❌ Error fetching course history:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch course history',
      error: error.message
    });
  }
});

// POST /enrollment - Add a single enrollment
router.post('/enrollment', authenticateToken, async (req, res) => {
  try {
    const {
      studentId, studentName, studentEmail,
      courseId, courseCode, courseName,
      credits, semester, enrollmentYear, enrollmentDate,
      status = 'enrolled'
    } = req.body;

    console.log('📝 Adding enrollment for student:', studentId);
    console.log('👤 Authenticated user:', req.user?.email);

    // Extract semester number
    let semesterNumber = semester;
    if (typeof semester === 'string' && semester.includes('Semester')) {
      semesterNumber = parseInt(semester.replace('Semester', '').trim());
    }

    // Check if already exists
    const [existing] = await pool.execute(
      'SELECT id FROM course_history WHERE student_id = ? AND course_code = ?',
      [studentId, courseCode]
    );

    if (existing.length > 0) {
      // Update existing
      await pool.execute(
        `UPDATE course_history SET 
          status = ?,
          semester = ?,
          enrollment_year = ?,
          enrollment_date = ?,
          updated_at = NOW()
        WHERE student_id = ? AND course_code = ?`,
        [status, semesterNumber, enrollmentYear, enrollmentDate, studentId, courseCode]
      );
      
      return res.json({
        success: true,
        message: 'Enrollment updated successfully'
      });
    }

    // Insert new
    const [result] = await pool.execute(
      `INSERT INTO course_history (
        student_id, student_name, student_email,
        course_id, course_code, course_name,
        credits, semester, enrollment_year, enrollment_date, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        studentId, studentName || null, studentEmail || null,
        courseId || null, courseCode, courseName,
        credits || null, semesterNumber || null, enrollmentYear || null,
        enrollmentDate || null, status
      ]
    );

    res.json({
      success: true,
      message: 'Enrollment recorded successfully',
      data: { id: result.insertId }
    });

  } catch (error) {
    console.error('❌ Error adding enrollment:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /enrollments/bulk - Add multiple enrollments at once
router.post('/enrollments/bulk', authenticateToken, async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const { studentId, studentName, studentEmail, courses } = req.body;
    console.log(`📝 Bulk enrolling ${courses?.length || 0} courses for student ${studentId}`);
    console.log('👤 Authenticated user:', req.user?.email);

    if (!courses || !Array.isArray(courses)) {
      return res.status(400).json({
        success: false,
        message: 'Courses array is required'
      });
    }

    await connection.beginTransaction();

    for (const course of courses) {
      // Extract semester number
      let semesterNumber = course.semester;
      if (typeof course.semester === 'string' && course.semester.includes('Semester')) {
        semesterNumber = parseInt(course.semester.replace('Semester', '').trim());
      }

      // Check if exists
      const [existing] = await connection.execute(
        'SELECT id FROM course_history WHERE student_id = ? AND course_code = ?',
        [studentId, course.courseCode || course.courseId]
      );

      if (existing.length === 0) {
        await connection.execute(
          `INSERT INTO course_history (
            student_id, student_name, student_email,
            course_id, course_code, course_name,
            credits, semester, enrollment_year, enrollment_date, status
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            studentId, 
            studentName || null, 
            studentEmail || null,
            course.courseDbId || course.id || null, 
            course.courseCode || course.courseId, 
            course.name || course.courseName,
            course.credits || null, 
            semesterNumber || null,
            course.enrollmentYear || new Date().getFullYear(), 
            course.enrollmentDate || new Date().toISOString().split('T')[0],
            course.status || 'enrolled'
          ]
        );
      } else {
        // Update existing if status is different
        await connection.execute(
          `UPDATE course_history SET 
            status = ?,
            semester = ?,
            enrollment_year = ?,
            enrollment_date = ?,
            updated_at = NOW()
          WHERE student_id = ? AND course_code = ?`,
          [
            course.status || 'enrolled', 
            semesterNumber || null,
            course.enrollmentYear || new Date().getFullYear(), 
            course.enrollmentDate || new Date().toISOString().split('T')[0],
            studentId, 
            course.courseCode || course.courseId
          ]
        );
      }
    }

    await connection.commit();

    res.json({
      success: true,
      message: `Successfully recorded enrollments for student ${studentId}`,
      data: { studentId, studentName, studentEmail, coursesCount: courses.length }
    });

  } catch (error) {
    await connection.rollback();
    console.error('❌ Error in bulk enrollment:', error);
    res.status(500).json({ success: false, message: error.message });
  } finally {
    connection.release();
  }
});

// PUT /enrollment/:studentId/:courseId - Update enrollment status
router.put('/enrollment/:studentId/:courseId', authenticateToken, async (req, res) => {
  try {
    const { studentId, courseId } = req.params;
    const { status, grade, score } = req.body;
    
    console.log(`📝 Updating enrollment for student ${studentId}, course ${courseId} to ${status}`);
    console.log('👤 Authenticated user:', req.user?.email);

    // First check if the enrollment exists
    const [existing] = await pool.execute(
      'SELECT id FROM course_history WHERE student_id = ? AND course_id = ?',
      [studentId, courseId]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Enrollment not found'
      });
    }

    await pool.execute(
      `UPDATE course_history SET 
        status = ?,
        grade = ?,
        score = ?,
        updated_at = NOW()
      WHERE student_id = ? AND course_id = ?`,
      [status, grade || null, score || null, studentId, courseId]
    );

    res.json({
      success: true,
      message: `Enrollment status updated to ${status}`
    });

  } catch (error) {
    console.error('❌ Error updating enrollment:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE /enrollment/:studentId/:courseId - Delete an enrollment
router.delete('/enrollment/:studentId/:courseId', authenticateToken, async (req, res) => {
  try {
    const { studentId, courseId } = req.params;
    
    console.log(`📝 Deleting enrollment for student ${studentId}, course ${courseId}`);
    console.log('👤 Authenticated user:', req.user?.email);

    const [result] = await pool.execute(
      'DELETE FROM course_history WHERE student_id = ? AND course_id = ?',
      [studentId, courseId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Enrollment not found'
      });
    }

    res.json({
      success: true,
      message: 'Enrollment deleted successfully'
    });

  } catch (error) {
    console.error('❌ Error deleting enrollment:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /student/:studentId/stats - Get only statistics for a student
router.get('/student/:studentId/stats', authenticateToken, async (req, res) => {
  try {
    const { studentId } = req.params;

    const [rows] = await pool.execute(
      `SELECT 
        COUNT(*) as total_courses,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_courses,
        SUM(CASE WHEN status = 'enrolled' THEN 1 ELSE 0 END) as current_courses,
        SUM(CASE WHEN status = 'dropped' THEN 1 ELSE 0 END) as dropped_courses,
        SUM(credits) as total_credits,
        SUM(CASE WHEN status = 'completed' THEN credits ELSE 0 END) as completed_credits,
        SUM(CASE WHEN status = 'enrolled' THEN credits ELSE 0 END) as current_credits
      FROM course_history 
      WHERE student_id = ?`,
      [studentId]
    );

    const stats = rows[0] || {
      total_courses: 0,
      completed_courses: 0,
      current_courses: 0,
      dropped_courses: 0,
      total_credits: 0,
      completed_credits: 0,
      current_credits: 0
    };

    res.json({
      success: true,
      data: stats
    });

  } catch (error) {
    console.error('❌ Error fetching student statistics:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch student statistics',
      error: error.message
    });
  }
});

// GET /check/:studentId/:courseId - Check if a specific enrollment exists
router.get('/check/:studentId/:courseId', authenticateToken, async (req, res) => {
  try {
    const { studentId, courseId } = req.params;

    const [rows] = await pool.execute(
      'SELECT id, status FROM course_history WHERE student_id = ? AND course_id = ?',
      [studentId, courseId]
    );

    res.json({
      success: true,
      exists: rows.length > 0,
      data: rows[0] || null
    });

  } catch (error) {
    console.error('❌ Error checking enrollment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to check enrollment',
      error: error.message
    });
  }
});

// GET /debug/routes - Show all available routes
router.get('/debug/routes', (req, res) => {
  const routes = [
    { method: 'GET', path: '/student/:studentId', description: 'Get student course history' },
    { method: 'GET', path: '/student/:studentId/stats', description: 'Get student statistics only' },
    { method: 'GET', path: '/check/:studentId/:courseId', description: 'Check if enrollment exists' },
    { method: 'POST', path: '/enrollment', description: 'Add single enrollment' },
    { method: 'POST', path: '/enrollments/bulk', description: 'Bulk add enrollments' },
    { method: 'PUT', path: '/enrollment/:studentId/:courseId', description: 'Update enrollment status' },
    { method: 'DELETE', path: '/enrollment/:studentId/:courseId', description: 'Delete enrollment' },
    { method: 'GET', path: '/debug/routes', description: 'List all routes' }
  ];

  res.json({
    success: true,
    message: 'Available routes in history service',
    routes
  });
});

module.exports = router;
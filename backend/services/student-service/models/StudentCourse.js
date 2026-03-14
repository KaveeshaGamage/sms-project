// backend/services/student-service/models/StudentCourse.js
const pool = require('../db.config');
const axios = require('axios');
const HistoryClient = require('../utils/historyClient');

// Use environment variable for gateway URL with fallback
const GATEWAY_URL = process.env.GATEWAY_URL || 'http://api-gateway:5000';

class StudentCourse {
  // ==================== BASIC CRUD OPERATIONS ====================

  /**
   * Add a single course enrollment for a student
   */
  static async addCourse(data) {
    const { 
      studentId, 
      courseId, 
      courseCode, 
      courseName, 
      credits, 
      semester, 
      enrollmentYear, 
      enrollmentDate,
      studentName,
      studentEmail,
      token,
      status = 'enrolled'
    } = data;

    try {
      // Check if already enrolled
      const [existing] = await pool.execute(
        'SELECT id FROM student_courses WHERE student_id = ? AND course_id = ? AND semester = ? AND enrollment_year = ?',
        [studentId, courseId, semester, enrollmentYear]
      );

      if (existing.length > 0) {
        throw new Error('Student already enrolled in this course for this semester');
      }

      // Insert into student_courses
      const [result] = await pool.execute(
        `INSERT INTO student_courses 
         (student_id, course_id, course_code, course_name, credits, semester, enrollment_year, enrollment_date, status) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [studentId, courseId, courseCode, courseName, credits, semester, enrollmentYear, enrollmentDate, status]
      );

      console.log('✅ Course added to student_courses, ID:', result.insertId);

      // Update participant count in course service
      await this.updateCourseParticipantCount(courseId, token);

      // Sync to history service using HistoryClient
      try {
        console.log(`📤 Using HistoryClient to add enrollment for course ${courseId}`);
        console.log(`🔑 Token present: ${!!token}`);
        
        const historyResult = await HistoryClient.addEnrollment({
          studentId,
          studentName: studentName || data.studentName,
          studentEmail: studentEmail || data.studentEmail,
          courseId,
          courseCode,
          courseName,
          credits,
          semester,
          enrollmentYear,
          enrollmentDate,
          status
        }, token);
        
        if (historyResult) {
          console.log('✅ Synced to history service successfully');
        } else {
          console.log('⚠️ HistoryClient returned null');
        }
      } catch (historyError) {
        console.error('⚠️ Failed to sync to history service:', historyError.message);
        if (historyError.response) {
          console.error('   Status:', historyError.response.status);
          console.error('   Data:', historyError.response.data);
        }
      }

      return result.insertId;
    } catch (error) {
      console.error('❌ Error adding course:', error);
      throw error;
    }
  }

  /**
   * Add multiple courses for a student
   */
  static async addMultipleCourses(studentId, courses, studentData = {}) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      console.log(`📚 Adding ${courses.length} courses for student ${studentId}`);

      for (const course of courses) {
        const courseDbId = course.courseDbId || course.id;
        const semester = course.semester;
        const enrollmentYear = course.enrollmentYear || new Date().getFullYear();

        // Check if already enrolled
        const [existing] = await connection.execute(
          'SELECT id FROM student_courses WHERE student_id = ? AND course_id = ? AND semester = ? AND enrollment_year = ?',
          [studentId, courseDbId, semester, enrollmentYear]
        );

        if (existing.length === 0) {
          // Insert only if not already enrolled
          await connection.execute(
            `INSERT INTO student_courses 
              (student_id, course_id, course_code, course_name, credits, semester, enrollment_year, enrollment_date, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              studentId, 
              courseDbId, 
              course.courseId, 
              course.name, 
              course.credits, 
              semester, 
              enrollmentYear,
              course.enrollmentDate || new Date().toISOString().split('T')[0],
              'enrolled'
            ]
          );
          console.log(`  ✅ Added course: ${course.courseId} - ${course.name}`);

          // Update participant count for added course
          await this.updateCourseParticipantCount(courseDbId, studentData.token);
        } else {
          console.log(`  ⚠️ Course already enrolled: ${course.courseId} - ${course.name}`);
        }
      }

      await connection.commit();
      console.log(`✅ Added ${courses.length} courses for student ${studentId}`);

      // Sync to history service using HistoryClient
      try {
        console.log(`📤 Using HistoryClient to bulk add enrollments for student ${studentId}`);
        
        const formattedCourses = courses.map(c => ({
          courseDbId: c.courseDbId || c.id,
          courseId: c.courseId,
          name: c.name,
          credits: c.credits,
          semester: c.semester,
          enrollmentYear: c.enrollmentYear || new Date().getFullYear(),
          enrollmentDate: c.enrollmentDate || new Date().toISOString().split('T')[0],
          status: 'enrolled'
        }));

        const historyResult = await HistoryClient.addBulkEnrollments(
          studentId,
          studentData.studentName,
          studentData.studentEmail,
          formattedCourses,
          studentData.token
        );
        
        if (historyResult) {
          console.log('✅ Synced to history service successfully');
        } else {
          console.log('⚠️ HistoryClient returned null');
        }
      } catch (historyError) {
        console.error('⚠️ Failed to sync to history service:', historyError.message);
        if (historyError.response) {
          console.error('   Status:', historyError.response.status);
          console.error('   Data:', historyError.response.data);
        }
        // Don't throw - we don't want to fail the main operation if history fails
      }

      return true;
    } catch (error) {
      await connection.rollback();
      console.error('❌ Error adding multiple courses:', error);
      throw error;
    } finally {
      connection.release();
    }
  }

  /**
   * Remove a course from a student (drop)
   */
  static async removeCourse(studentId, courseId, studentData = {}) {
    // First get the course details before removing
    const [courseDetails] = await pool.execute(
      'SELECT * FROM student_courses WHERE student_id = ? AND course_id = ?',
      [studentId, courseId]
    );

    const [result] = await pool.execute(
      'DELETE FROM student_courses WHERE student_id = ? AND course_id = ?',
      [studentId, courseId]
    );

    if (result.affectedRows > 0 && courseDetails.length > 0) {
      // Update participant count in course service
      await this.updateCourseParticipantCount(courseId, studentData.token);

      // ✅ FIXED: Use HistoryClient to update history
      if (studentData.token) {
        try {
          console.log(`📤 Using HistoryClient to update dropped status for course ${courseId}`);
          
          const historyResult = await HistoryClient.updateCourseStatus(
            studentId,
            courseId,
            'dropped',
            null, // grade
            null, // score
            studentData.token
          );
          
          if (historyResult) {
            console.log(`✅ Successfully updated course ${courseId} status to dropped in history`);
          } else {
            console.log(`⚠️ HistoryClient returned null for course ${courseId}`);
          }
        } catch (error) {
          console.error(`❌ Failed to update history for course ${courseId}:`, error.message);
          if (error.response) {
            console.error('   Status:', error.response.status);
            console.error('   Data:', error.response.data);
          }
        }
      } else {
        console.log('⚠️ No token provided, skipping history update for dropped course');
      }
    }

    return result.affectedRows > 0;
  }

  /**
   * Update all courses for a student (used in PUT /students/:id)
   */
  static async updateStudentCourses(studentId, newCourses, studentData = {}) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      console.log(`📚 Updating courses for student ${studentId}, ${newCourses.length} new courses`);

      // Get current enrollments
      const [currentEnrollments] = await connection.execute(
        'SELECT course_id, status FROM student_courses WHERE student_id = ?',
        [studentId]
      );

      const currentCourseIds = currentEnrollments.map(e => e.course_id);
      const newCourseIds = newCourses.map(c => c.courseDbId || c.id);

      // Find courses to remove (unenroll)
      const toRemove = currentCourseIds.filter(id => !newCourseIds.includes(id));
      for (const courseId of toRemove) {
        await connection.execute(
          'DELETE FROM student_courses WHERE student_id = ? AND course_id = ?',
          [studentId, courseId]
        );
        console.log(`  🗑️ Removed course ID: ${courseId}`);
        
        // Update participant count for removed course
        await this.updateCourseParticipantCount(courseId, studentData.token);

        // Update status to 'dropped' in history service using HistoryClient
        if (studentData.token) {
          try {
            const historyResult = await HistoryClient.updateCourseStatus(
              studentId,
              courseId,
              'dropped',
              null,
              null,
              studentData.token
            );
            if (historyResult) {
              console.log(`  ✅ Updated dropped status in history for course ${courseId}`);
            } else {
              console.log(`  ⚠️ HistoryClient returned null for course ${courseId}`);
            }
          } catch (historyError) {
            console.error(`  ⚠️ Failed to update history for removed course ${courseId}:`, historyError.message);
          }
        }
      }

      // Find courses to add
      const toAdd = newCourses.filter(c => !currentCourseIds.includes(c.courseDbId || c.id));
      for (const course of toAdd) {
        const courseDbId = course.courseDbId || course.id;
        const semester = course.semester;
        const enrollmentYear = course.enrollmentYear || new Date().getFullYear();

        // Check if already enrolled (prevent duplicates)
        const [existing] = await connection.execute(
          'SELECT id FROM student_courses WHERE student_id = ? AND course_id = ? AND semester = ? AND enrollment_year = ?',
          [studentId, courseDbId, semester, enrollmentYear]
        );

        if (existing.length === 0) {
          await connection.execute(
            `INSERT INTO student_courses 
              (student_id, course_id, course_code, course_name, credits, semester, enrollment_year, enrollment_date, status) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              studentId, 
              courseDbId, 
              course.courseId, 
              course.name, 
              course.credits, 
              semester, 
              enrollmentYear,
              course.enrollmentDate || new Date().toISOString().split('T')[0],
              course.status || 'enrolled'
            ]
          );
          console.log(`  ➕ Added course: ${course.courseId} - ${course.name}`);

          // Update participant count for added course
          await this.updateCourseParticipantCount(courseDbId, studentData.token);

          // Add to history service using HistoryClient
          if (studentData.token) {
            try {
              const historyResult = await HistoryClient.addEnrollment({
                studentId,
                studentName: studentData.studentName,
                studentEmail: studentData.studentEmail,
                courseId: courseDbId,
                courseCode: course.courseId,
                courseName: course.name,
                credits: course.credits,
                semester: semester,
                enrollmentYear: enrollmentYear,
                enrollmentDate: course.enrollmentDate || new Date().toISOString().split('T')[0],
                status: course.status || 'enrolled'
              }, studentData.token);
              
              if (historyResult) {
                console.log(`  ✅ Added to history for course ${course.courseId}`);
              } else {
                console.log(`  ⚠️ HistoryClient returned null for course ${course.courseId}`);
              }
            } catch (historyError) {
              console.error(`  ⚠️ Failed to add to history for course ${course.courseId}:`, historyError.message);
            }
          }
        }
      }

      await connection.commit();
      console.log(`✅ Updated courses for student ${studentId}: removed ${toRemove.length}, added ${toAdd.length}`);
      return true;
    } catch (error) {
      await connection.rollback();
      console.error('❌ Error updating student courses:', error);
      throw error;
    } finally {
      connection.release();
    }
  }

  /**
   * Update participant count in course service
   */
  static async updateCourseParticipantCount(courseId, token) {
    try {
      // First, get the actual count from student_courses (only enrolled students)
      const [countResult] = await pool.execute(
        'SELECT COUNT(*) as count FROM student_courses WHERE course_id = ? AND status = "enrolled"',
        [courseId]
      );

      const actualCount = countResult[0].count;

      // Update the course service
      const courseServiceUrl = `${GATEWAY_URL}/api/courses/${courseId}/sync-participants`;
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      
      await axios.post(courseServiceUrl, {
        count: actualCount
      }, { headers });

      console.log(`✅ Updated participant count for course ${courseId} to ${actualCount}`);
      return actualCount;
    } catch (error) {
      console.error(`⚠️ Failed to update participant count for course ${courseId}:`, error.message);
      return null;
    }
  }

  // ==================== QUERY METHODS ====================

  /**
   * Get course history for a student with filters
   */
  static async getCourseHistory(studentId, filters = {}) {
    let query = `
      SELECT 
        sc.*,
        sc.course_name as name,
        sc.course_code as courseId,
        CONCAT(s.first_name, ' ', s.last_name) as student_name,
        s.email as student_email
      FROM student_courses sc
      LEFT JOIN students s ON sc.student_id = s.id
      WHERE sc.student_id = ?
    `;
    const params = [studentId];

    if (filters.status && filters.status !== 'all') {
      query += ' AND sc.status = ?';
      params.push(filters.status);
    }

    if (filters.year && filters.year !== 'all') {
      query += ' AND sc.enrollment_year = ?';
      params.push(filters.year);
    }

    if (filters.semester && filters.semester !== 'all') {
      query += ' AND sc.semester = ?';
      params.push(filters.semester);
    }

    if (filters.search) {
      query += ` AND (
        sc.course_name LIKE ? OR 
        sc.course_code LIKE ?
      )`;
      const searchTerm = `%${filters.search}%`;
      params.push(searchTerm, searchTerm);
    }

    query += ' ORDER BY sc.enrollment_year DESC, sc.semester DESC, sc.created_at DESC';

    const [rows] = await pool.execute(query, params);
    return rows;
  }

  /**
   * Get statistics for a student
   */
  static async getStudentStatistics(studentId) {
    const [rows] = await pool.execute(
      `SELECT 
        COUNT(*) as total_courses,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_courses,
        SUM(CASE WHEN status = 'enrolled' THEN 1 ELSE 0 END) as current_courses,
        SUM(CASE WHEN status = 'dropped' THEN 1 ELSE 0 END) as dropped_courses,
        SUM(credits) as total_credits,
        SUM(CASE WHEN status = 'completed' THEN credits ELSE 0 END) as completed_credits,
        SUM(CASE WHEN status = 'enrolled' THEN credits ELSE 0 END) as current_credits
      FROM student_courses
      WHERE student_id = ?`,
      [studentId]
    );

    return rows[0] || {
      total_courses: 0,
      completed_courses: 0,
      current_courses: 0,
      dropped_courses: 0,
      total_credits: 0,
      completed_credits: 0,
      current_credits: 0
    };
  }

  /**
   * Get available years for filtering
   */
  static async getAvailableYears(studentId) {
    const [rows] = await pool.execute(
      'SELECT DISTINCT enrollment_year FROM student_courses WHERE student_id = ? ORDER BY enrollment_year DESC',
      [studentId]
    );
    return rows.map(r => r.enrollment_year);
  }

  /**
   * Get all courses for a student
   */
  static async getCoursesByStudent(studentId) {
    const [rows] = await pool.execute(
      `SELECT 
        sc.*,
        sc.course_name as name,
        sc.course_code as courseId
      FROM student_courses sc
      WHERE sc.student_id = ?
      ORDER BY sc.enrollment_year DESC, sc.semester DESC`,
      [studentId]
    );
    return rows;
  }

  /**
   * Get a single course by ID
   */
  static async getCourseById(id) {
    const [rows] = await pool.execute(
      'SELECT * FROM student_courses WHERE id = ?',
      [id]
    );
    return rows[0];
  }

  /**
   * Get courses by filters
   */
  static async getCoursesByFilters(filters = {}) {
    let query = 'SELECT * FROM student_courses WHERE 1=1';
    const params = [];

    if (filters.studentId) {
      query += ' AND student_id = ?';
      params.push(filters.studentId);
    }

    if (filters.status) {
      query += ' AND status = ?';
      params.push(filters.status);
    }

    if (filters.year) {
      query += ' AND enrollment_year = ?';
      params.push(filters.year);
    }

    if (filters.semester) {
      query += ' AND semester = ?';
      params.push(filters.semester);
    }

    query += ' ORDER BY enrollment_year DESC, semester DESC';

    const [rows] = await pool.execute(query, params);
    return rows;
  }

  // ==================== UPDATE METHODS ====================

  /**
   * Update course status (complete/drop) - WITH GRADE AND SCORE SUPPORT
   */
  static async updateCourseStatus(studentId, courseId, status, grade = null, score = null, options = {}) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      console.log('🔄 Updating course status:', { 
        studentId, 
        courseId, 
        status, 
        grade, 
        score,
        hasToken: !!options.token 
      });

      // Update in local database
      const [result] = await connection.execute(
        `UPDATE student_courses 
         SET status = ?, grade = ?, score = ?, updated_at = NOW()
         WHERE student_id = ? AND course_id = ?`,
        [status, grade, score, studentId, courseId]
      );

      console.log('📊 Update result:', result);

      if (result.affectedRows > 0) {
        // Update participant count in course service
        await this.updateCourseParticipantCount(courseId, options.token);

        // ✅ FIXED: Sync to history service with grade and score
        if (options.token) {
          try {
            console.log(`📤 Syncing to history service with status: ${status}, grade: ${grade}, score: ${score}`);
            
            const historyResult = await HistoryClient.updateCourseStatus(
              studentId,
              courseId,
              status,
              grade,  // ✅ Make sure grade is passed
              score,  // ✅ Make sure score is passed
              options.token
            );
            
            if (historyResult) {
              console.log(`✅ Successfully synced course ${courseId} to history with status ${status}`);
              if (grade) console.log(`   Grade: ${grade}, Score: ${score}`);
            } else {
              console.log(`⚠️ HistoryClient returned null for course ${courseId}`);
            }
          } catch (historyError) {
            console.error(`❌ Failed to sync to history for course ${courseId}:`, historyError.message);
            if (historyError.response) {
              console.error('   Status:', historyError.response.status);
              console.error('   Data:', historyError.response.data);
            }
          }
        } else {
          console.log('⚠️ No token provided, skipping history sync');
        }
      }

      await connection.commit();
      return result.affectedRows > 0;
    } catch (error) {
      await connection.rollback();
      console.error('❌ Error updating course status:', error);
      throw error;
    } finally {
      connection.release();
    }
  }

  /**
   * Update a course by ID
   */
  static async updateCourse(id, updateData) {
    const fields = [];
    const values = [];

    const allowedFields = ['course_code', 'course_name', 'credits', 'semester', 'enrollment_year', 'enrollment_date', 'status', 'grade', 'score'];
    
    for (const field of allowedFields) {
      if (updateData[field] !== undefined) {
        fields.push(`${field} = ?`);
        values.push(updateData[field]);
      }
    }

    if (fields.length === 0) return false;

    values.push(id);
    const query = `UPDATE student_courses SET ${fields.join(', ')} WHERE id = ?`;
    
    const [result] = await pool.execute(query, values);
    return result.affectedRows > 0;
  }

  // ==================== BULK OPERATIONS ====================

  /**
   * Bulk add multiple courses
   */
  static async bulkAddCourses(coursesData) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const results = [];
      for (const data of coursesData) {
        const [result] = await connection.execute(
          `INSERT INTO student_courses 
            (student_id, course_id, course_code, course_name, credits, semester, enrollment_year, enrollment_date, status)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            data.studentId,
            data.courseId,
            data.courseCode,
            data.courseName,
            data.credits,
            data.semester,
            data.enrollmentYear || new Date().getFullYear(),
            data.enrollmentDate || new Date().toISOString().split('T')[0],
            data.status || 'enrolled'
          ]
        );
        results.push({ id: result.insertId, ...data });
      }

      await connection.commit();
      return results;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  /**
   * Bulk update course statuses
   */
  static async bulkUpdateStatus(courseIds, status, studentData = {}) {
    if (!courseIds.length) return { updated: 0 };

    const placeholders = courseIds.map(() => '?').join(',');
    const query = `UPDATE student_courses SET status = ? WHERE id IN (${placeholders})`;
    
    const [result] = await pool.execute(query, [status, ...courseIds]);

    // If we have student data, update each course in history service
    if (result.affectedRows > 0 && studentData.studentId && studentData.token) {
      for (const courseId of courseIds) {
        try {
          const historyResult = await HistoryClient.updateCourseStatus(
            studentData.studentId,
            courseId,
            status,
            null,
            null,
            studentData.token
          );
          if (!historyResult) {
            console.log(`⚠️ HistoryClient returned null for course ${courseId}`);
          }
        } catch (error) {
          console.error(`❌ Failed to update course ${courseId} in history:`, error.message);
        }
      }
    }

    return { updated: result.affectedRows };
  }

  /**
   * Bulk delete courses
   */
  static async bulkDeleteCourses(courseIds) {
    if (!courseIds.length) return { deleted: 0 };

    const placeholders = courseIds.map(() => '?').join(',');
    const query = `DELETE FROM student_courses WHERE id IN (${placeholders})`;
    
    const [result] = await pool.execute(query, courseIds);
    
    return { deleted: result.affectedRows };
  }

  // ==================== STATISTICS AND REPORTS ====================

  /**
   * Get department statistics
   */
  static async getDepartmentStatistics(department) {
    const [rows] = await pool.execute(
      `SELECT 
        sc.status,
        COUNT(*) as count,
        SUM(sc.credits) as total_credits,
        AVG(sc.credits) as avg_credits
      FROM student_courses sc
      JOIN students s ON sc.student_id = s.id
      WHERE s.department = ?
      GROUP BY sc.status`,
      [department]
    );
    return rows;
  }

  /**
   * Get course enrollment statistics
   */
  static async getCourseEnrollmentStats(courseId) {
    const [rows] = await pool.execute(
      `SELECT 
        enrollment_year,
        semester,
        COUNT(*) as enrolled_count,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_count,
        SUM(CASE WHEN status = 'dropped' THEN 1 ELSE 0 END) as dropped_count
      FROM student_courses
      WHERE course_id = ?
      GROUP BY enrollment_year, semester
      ORDER BY enrollment_year DESC, semester DESC`,
      [courseId]
    );
    return rows;
  }

  /**
   * Get overall statistics
   */
  static async getOverallStatistics() {
    const [rows] = await pool.execute(
      `SELECT 
        COUNT(DISTINCT student_id) as total_students_with_courses,
        COUNT(*) as total_enrollments,
        SUM(credits) as total_credits,
        AVG(credits) as avg_credits_per_course,
        SUM(CASE WHEN status = 'enrolled' THEN 1 ELSE 0 END) as active_enrollments,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_enrollments,
        SUM(CASE WHEN status = 'dropped' THEN 1 ELSE 0 END) as dropped_enrollments
      FROM student_courses`
    );
    return rows[0];
  }

  // ==================== VALIDATION METHODS ====================

  /**
   * Check if a student is already enrolled in a course for a given semester/year
   */
  static async checkConflicts(studentId, courseId, semester, year) {
    const [rows] = await pool.execute(
      `SELECT * FROM student_courses 
       WHERE student_id = ? AND course_id = ? AND semester = ? AND enrollment_year = ?`,
      [studentId, courseId, semester, year]
    );
    return rows.length > 0;
  }

  /**
   * Get student schedule for a specific semester/year
   */
  static async getStudentSchedule(studentId, year, semester) {
    const [rows] = await pool.execute(
      `SELECT sc.*, c.course_days, c.course_time, c.venue
       FROM student_courses sc
       JOIN courses c ON sc.course_id = c.id
       WHERE sc.student_id = ? AND sc.enrollment_year = ? AND sc.semester = ? AND sc.status != 'dropped'`,
      [studentId, year, semester]
    );
    return rows;
  }
}

module.exports = StudentCourse;
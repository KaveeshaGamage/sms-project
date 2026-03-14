// backend/services/student-service/models/Student.js
const pool = require('../db.config');
const HistoryClient = require('../utils/historyClient');

class Student {
  // ==================== BASIC CRUD OPERATIONS ====================

  static async findAll(filters = {}) {
    let query = `
      SELECT 
        s.*,
        CONCAT(s.first_name, ' ', s.last_name) as name,
        COUNT(DISTINCT sc.id) as courses_count
      FROM students s
      LEFT JOIN student_courses sc ON s.id = sc.student_id AND sc.status = 'enrolled'
      WHERE 1=1
    `;
    const params = [];

    if (filters.department && filters.department !== 'all') {
      query += ' AND s.department = ?';
      params.push(filters.department);
    }

    if (filters.status && filters.status !== 'all') {
      query += ' AND s.status = ?';
      params.push(filters.status);
    }

    if (filters.search) {
      query += ` AND (
        s.first_name LIKE ? OR 
        s.last_name LIKE ? OR 
        s.student_id LIKE ? OR 
        s.email LIKE ?
      )`;
      const searchTerm = `%${filters.search}%`;
      params.push(searchTerm, searchTerm, searchTerm, searchTerm);
    }

    query += ' GROUP BY s.id ORDER BY s.created_at DESC';

    const [rows] = await pool.execute(query, params);
    
    return rows.map(row => ({
      ...row,
      name: row.name || `${row.first_name} ${row.last_name}`.trim(),
      previousGPA: row.previous_gpa,
      enrollmentYear: row.enrollment_year,
      dateOfBirth: row.date_of_birth,
      zipCode: row.zip_code,
      courses_count: row.courses_count || 0
    }));
  }

  static async findById(id) {
    const [rows] = await pool.execute(
      `SELECT 
        s.*,
        CONCAT(s.first_name, ' ', s.last_name) as name
      FROM students s
      WHERE s.id = ?`,
      [id]
    );
    
    if (rows.length === 0) return null;
    
    const student = rows[0];
    return {
      ...student,
      name: student.name || `${student.first_name} ${student.last_name}`.trim(),
      previousGPA: student.previous_gpa,
      enrollmentYear: student.enrollment_year,
      dateOfBirth: student.date_of_birth,
      zipCode: student.zip_code
    };
  }

  static async findByStudentId(studentId) {
    const [rows] = await pool.execute(
      `SELECT 
        s.*,
        CONCAT(s.first_name, ' ', s.last_name) as name
      FROM students s
      WHERE s.student_id = ?`,
      [studentId]
    );
    
    if (rows.length === 0) return null;
    
    const student = rows[0];
    return {
      ...student,
      name: student.name || `${student.first_name} ${student.last_name}`.trim(),
      previousGPA: student.previous_gpa,
      enrollmentYear: student.enrollment_year,
      dateOfBirth: student.date_of_birth,
      zipCode: student.zip_code
    };
  }

  static async create(studentData) {
    const {
      firstName, lastName, dateOfBirth, gender, nationality,
      email, phone, address, zipCode, city,
      studentId, semester, faculty, department,
      status = 'active', previousGPA, enrollmentYear
    } = studentData;

    const [result] = await pool.execute(
      `INSERT INTO students (
        student_id, first_name, last_name, email, phone,
        date_of_birth, gender, nationality, address, city, zip_code,
        faculty, department, semester, enrollment_year, previous_gpa, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        studentId, firstName, lastName, email, phone,
        dateOfBirth || null, gender || null, nationality || null,
        address || null, city || null, zipCode || null,
        faculty, department, semester || null, enrollmentYear || null,
        previousGPA || null, status
      ]
    );

    return result.insertId;
  }

  static async update(id, studentData) {
    const {
      firstName, lastName, dateOfBirth, gender, nationality,
      email, phone, address, zipCode, city,
      studentId, semester, faculty, department,
      status, previousGPA, enrollmentYear
    } = studentData;

    const [result] = await pool.execute(
      `UPDATE students SET
        student_id = ?, first_name = ?, last_name = ?, email = ?, phone = ?,
        date_of_birth = ?, gender = ?, nationality = ?, address = ?, city = ?, zip_code = ?,
        faculty = ?, department = ?, semester = ?, enrollment_year = ?, previous_gpa = ?, status = ?
      WHERE id = ?`,
      [
        studentId, firstName, lastName, email, phone,
        dateOfBirth || null, gender || null, nationality || null,
        address || null, city || null, zipCode || null,
        faculty, department, semester || null, enrollmentYear || null,
        previousGPA || null, status,
        id
      ]
    );

    return result.affectedRows > 0;
  }

  static async delete(id) {
    const [result] = await pool.execute('DELETE FROM students WHERE id = ?', [id]);
    return result.affectedRows > 0;
  }

  // ==================== COURSE ENROLLMENT METHODS ====================

  static async findCourses(studentId) {
    const [rows] = await pool.execute(
      `SELECT 
        sc.*,
        sc.course_name as name,
        sc.course_code as courseId,
        CASE 
          WHEN sc.status = 'enrolled' THEN 'Enrolled'
          WHEN sc.status = 'completed' THEN 'Completed'
          WHEN sc.status = 'dropped' THEN 'Dropped'
          ELSE sc.status
        END as status_label
      FROM student_courses sc
      WHERE sc.student_id = ?
      ORDER BY 
        CASE sc.status
          WHEN 'enrolled' THEN 1
          WHEN 'completed' THEN 2
          WHEN 'dropped' THEN 3
          ELSE 4
        END,
        sc.enrollment_year DESC, 
        sc.semester DESC`,
      [studentId]
    );
    return rows;
  }

  static async getStudentBasicInfo(studentId) {
    const [rows] = await pool.execute(
      'SELECT id, student_id, first_name, last_name, email FROM students WHERE id = ?',
      [studentId]
    );
    
    if (rows.length === 0) return null;
    
    const student = rows[0];
    return {
      id: student.id,
      studentId: student.student_id,
      name: `${student.first_name} ${student.last_name}`.trim(),
      email: student.email
    };
  }

  static async getCourseDetails(courseId) {
    // This would typically call the course service
    // In a microservices architecture, you'd make an HTTP call to course service
    try {
      // Placeholder - in production, call course service API
      const axios = require('axios');
      const response = await axios.get(`http://localhost:5001/api/courses/${courseId}`);
      if (response.data.success) {
        return response.data.course;
      }
      return null;
    } catch (error) {
      console.error('Error getting course details from course service:', error.message);
      return null;
    }
  }

  // NEW METHOD: Add multiple courses for a student (used when creating a student with courses)
  static async addMultipleCourses(studentId, courses, studentData, token = null) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // Insert all courses
      for (const course of courses) {
        // Check if course already exists
        const [existing] = await connection.execute(
          'SELECT * FROM student_courses WHERE student_id = ? AND course_id = ?',
          [studentId, course.id]
        );

        if (existing.length > 0) {
          // Update existing if needed
          if (existing[0].status !== (course.status || 'enrolled')) {
            await connection.execute(
              'UPDATE student_courses SET status = ? WHERE student_id = ? AND course_id = ?',
              [course.status || 'enrolled', studentId, course.id]
            );
          }
        } else {
          // Insert new enrollment
          await connection.execute(
            `INSERT INTO student_courses 
             (student_id, course_id, course_code, course_name, credits, semester, enrollment_year, enrollment_date, status) 
             VALUES (?, ?, ?, ?, ?, ?, YEAR(NOW()), NOW(), ?)`,
            [
              studentId, 
              course.id, 
              course.courseId || course.course_id, 
              course.name, 
              course.credits, 
              course.semester || 1,
              course.status || 'enrolled'
            ]
          );
        }
      }

      await connection.commit();

      // Format courses for history
      const formattedCourses = courses.map(course => ({
        courseDbId: course.id,
        courseId: course.courseId || course.course_id,
        name: course.name,
        credits: course.credits,
        semester: course.semester || 1,
        enrollmentYear: new Date().getFullYear(),
        enrollmentDate: new Date().toISOString().split('T')[0],
        status: course.status || 'enrolled',
        grade: null,
        score: null
      }));

      // Sync to history service with token
      HistoryClient.addBulkEnrollments(
        studentId,
        studentData.name,
        studentData.email,
        formattedCourses,
        token  // Pass the token to history client
      ).catch(err => console.error('Background history sync failed:', err.message));

      return true;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  // Updated to accept token
  static async enrollInCourse(studentId, courseId, courseData, semester, token = null) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // Get course details
      const course = courseData || await this.getCourseDetails(courseId);
      if (!course) {
        throw new Error('Course not found');
      }

      // Check if already enrolled
      const [existing] = await connection.execute(
        'SELECT * FROM student_courses WHERE student_id = ? AND course_id = ?',
        [studentId, courseId]
      );

      let insertId;
      if (existing.length > 0) {
        if (existing[0].status === 'enrolled') {
          throw new Error('Student already enrolled in this course');
        }
        // Update existing record
        await connection.execute(
          'UPDATE student_courses SET status = "enrolled", enrollment_date = NOW() WHERE student_id = ? AND course_id = ?',
          [studentId, courseId]
        );
        insertId = existing[0].id;
      } else {
        // Insert new enrollment
        const [result] = await connection.execute(
          `INSERT INTO student_courses 
           (student_id, course_id, course_code, course_name, credits, semester, enrollment_year, enrollment_date, status) 
           VALUES (?, ?, ?, ?, ?, ?, YEAR(NOW()), NOW(), 'enrolled')`,
          [studentId, courseId, course.courseId || course.course_id, course.name, course.credits, semester]
        );
        insertId = result.insertId;
      }

      await connection.commit();

      // Get student info for history
      const studentInfo = await this.getStudentBasicInfo(studentId);
      
      // Send to history service with token
      if (studentInfo) {
        HistoryClient.addEnrollment({
          studentId: studentInfo.id,
          studentName: studentInfo.name,
          studentEmail: studentInfo.email,
          courseId: courseId,
          courseCode: course.courseId || course.course_id,
          courseName: course.name,
          credits: course.credits,
          semester: semester,
          enrollmentYear: new Date().getFullYear(),
          enrollmentDate: new Date().toISOString().split('T')[0],
          status: 'enrolled'
        }, token).catch(err => console.error('Background history update failed:', err.message));
      }

      return insertId;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  // Updated to accept token
  static async dropCourse(studentId, courseId, token = null) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [result] = await connection.execute(
        'UPDATE student_courses SET status = "dropped" WHERE student_id = ? AND course_id = ? AND status = "enrolled"',
        [studentId, courseId]
      );

      if (result.affectedRows === 0) {
        throw new Error('Enrollment not found');
      }

      await connection.commit();

      // Update history with token
      HistoryClient.updateCourseStatus(studentId, courseId, 'dropped', null, null, token)
        .catch(err => console.error('Background history update failed:', err.message));

      return true;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  // Updated to accept token
  static async completeCourse(studentId, courseId, grade, score, token = null) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [result] = await connection.execute(
        'UPDATE student_courses SET status = "completed", grade = ?, score = ? WHERE student_id = ? AND course_id = ? AND status = "enrolled"',
        [grade || null, score || null, studentId, courseId]
      );

      if (result.affectedRows === 0) {
        throw new Error('Enrollment not found');
      }

      await connection.commit();

      // Update history with token
      HistoryClient.updateCourseStatus(studentId, courseId, 'completed', grade, score, token)
        .catch(err => console.error('Background history update failed:', err.message));

      return true;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  // ==================== BULK COURSE OPERATIONS ====================

  // Updated to accept token
  static async updateStudentCourses(studentId, courses, studentData, token = null) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // Get existing courses
      const [existingCourses] = await connection.execute(
        'SELECT course_id, status FROM student_courses WHERE student_id = ?',
        [studentId]
      );
      
      const existingMap = new Map(existingCourses.map(c => [c.course_id, c]));

      // Process each course
      for (const course of courses) {
        if (existingMap.has(course.id)) {
          // Update existing if status changed
          const existing = existingMap.get(course.id);
          if (existing.status !== (course.status || 'enrolled')) {
            await connection.execute(
              'UPDATE student_courses SET status = ? WHERE student_id = ? AND course_id = ?',
              [course.status || 'enrolled', studentId, course.id]
            );
          }
          existingMap.delete(course.id);
        } else {
          // Insert new enrollment
          await connection.execute(
            `INSERT INTO student_courses 
             (student_id, course_id, course_code, course_name, credits, semester, enrollment_year, enrollment_date, status) 
             VALUES (?, ?, ?, ?, ?, ?, YEAR(NOW()), NOW(), ?)`,
            [
              studentId, 
              course.id, 
              course.courseId || course.course_id, 
              course.name, 
              course.credits, 
              course.semester || 1,
              course.status || 'enrolled'
            ]
          );
        }
      }

      // Remove courses not in the new list
      for (const [courseId] of existingMap) {
        await connection.execute(
          'DELETE FROM student_courses WHERE student_id = ? AND course_id = ?',
          [studentId, courseId]
        );
      }

      await connection.commit();

      // Get updated courses for history
      const updatedCourses = await this.findCourses(studentId);
      
      const formattedCourses = updatedCourses.map(course => ({
        courseDbId: course.course_id,
        courseId: course.course_code,
        name: course.course_name,
        credits: course.credits,
        semester: course.semester,
        enrollmentYear: course.enrollment_year,
        enrollmentDate: course.enrollment_date ? new Date(course.enrollment_date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        status: course.status,
        grade: course.grade,
        score: course.score
      }));

      // Sync to history service with token
      HistoryClient.addBulkEnrollments(
        studentId,
        studentData.name,
        studentData.email,
        formattedCourses,
        token
      ).catch(err => console.error('Background history sync failed:', err.message));

      return true;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  // ==================== HISTORY SYNC METHODS ====================


  // Updated to accept token
  static async syncAllToHistory(token = null) {
    try {
      // Get all enrollments with student and course details
      const [enrollments] = await pool.execute(`
        SELECT 
          s.id as student_id,
          CONCAT(s.first_name, ' ', s.last_name) as student_name,
          s.email as student_email,
          sc.course_id,
          sc.course_code,
          sc.course_name,
          sc.credits,
          sc.semester,
          YEAR(sc.enrollment_date) as enrollment_year,
          sc.enrollment_date,
          sc.status,
          sc.grade,
          sc.score
        FROM student_courses sc
        JOIN students s ON sc.student_id = s.id
        ORDER BY s.id, sc.enrollment_date DESC
      `);

      console.log(`Found ${enrollments.length} enrollments to sync`);

      // Group by student
      const studentGroups = {};
      enrollments.forEach(enrollment => {
        if (!studentGroups[enrollment.student_id]) {
          studentGroups[enrollment.student_id] = {
            studentId: enrollment.student_id,
            studentName: enrollment.student_name,
            studentEmail: enrollment.student_email,
            courses: []
          };
        }
        
        // Format date to YYYY-MM-DD
        let enrollmentDate = enrollment.enrollment_date;
        if (enrollmentDate) {
          if (enrollmentDate instanceof Date) {
            enrollmentDate = enrollmentDate.toISOString().split('T')[0];
          } else if (typeof enrollmentDate === 'string') {
            enrollmentDate = enrollmentDate.split('T')[0];
            if (enrollmentDate.length > 10) {
              enrollmentDate = enrollmentDate.substring(0, 10);
            }
          }
        } else {
          enrollmentDate = new Date().toISOString().split('T')[0];
        }
        
        studentGroups[enrollment.student_id].courses.push({
          courseDbId: enrollment.course_id,
          courseId: enrollment.course_code,
          name: enrollment.course_name,
          credits: enrollment.credits,
          semester: enrollment.semester,
          enrollmentYear: enrollment.enrollment_year,
          enrollmentDate: enrollmentDate,
          status: enrollment.status,
          grade: enrollment.grade,
          score: enrollment.score
        });
      });

      // Send to history service
      const results = [];
      for (const studentId in studentGroups) {
        const group = studentGroups[studentId];
        const result = await HistoryClient.addBulkEnrollments(
          group.studentId,
          group.studentName,
          group.studentEmail,
          group.courses,
          token
        );
        results.push({
          studentId: group.studentId,
          studentName: group.studentName,
          coursesCount: group.courses.length,
          success: result !== null
        });
        console.log(`Synced ${group.courses.length} courses for student ${group.studentName}`);
      }

      return { 
        synced: enrollments.length, 
        students: Object.keys(studentGroups).length,
        results 
      };
    } catch (error) {
      console.error('Error syncing to history:', error);
      throw error;
    }
  }

  // Updated to accept token
  static async syncStudentToHistory(studentId, token = null) {
    try {
      console.log(`ðŸ”„ Syncing student ${studentId} to history...`);
      console.log(`ðŸ”‘ Token provided: ${token ? 'Yes' : 'No'}`);
      
      const student = await this.findById(studentId);
      if (!student) {
        throw new Error('Student not found');
      }

      const courses = await this.findCourses(studentId);
      console.log(`ðŸ“š Found ${courses.length} courses for student`);

      // Format courses for history with proper date format
      const formattedCourses = courses.map(course => {
        // Format date to YYYY-MM-DD
        let enrollmentDate = course.enrollment_date;
        if (enrollmentDate) {
          if (enrollmentDate instanceof Date) {
            enrollmentDate = enrollmentDate.toISOString().split('T')[0];
          } else if (typeof enrollmentDate === 'string') {
            enrollmentDate = enrollmentDate.split('T')[0];
            if (enrollmentDate.length > 10) {
              enrollmentDate = enrollmentDate.substring(0, 10);
            }
          }
        } else {
          enrollmentDate = new Date().toISOString().split('T')[0];
        }
        
        console.log(`Course ${course.course_code} date: ${enrollmentDate}`);
        
        return {
          courseDbId: course.course_id,
          courseId: course.course_code,
          name: course.course_name,
          credits: course.credits,
          semester: course.semester,
          enrollmentYear: course.enrollment_year,
          enrollmentDate: enrollmentDate,
          status: course.status,
          grade: course.grade,
          score: course.score
        };
      });

      console.log(`ðŸ“¤ Sending to history service with token: ${token ? 'Present' : 'Missing'}`);
      console.log(`ðŸ“¤ First course date: ${formattedCourses[0]?.enrollmentDate}`);
      
      const result = await HistoryClient.addBulkEnrollments(
        student.id,
        student.name,
        student.email,
        formattedCourses,
        token
      );

      console.log(`ðŸ“¥ HistoryClient result:`, result);

      if (result) {
        return { 
          synced: formattedCourses.length,
          student: student.name,
          success: true
        };
      } else {
        return { 
          synced: 0,
          student: student.name,
          success: false
        };
      }
    } catch (error) {
      console.error('Error syncing student to history:', error);
      return { 
        synced: 0,
        student: '',
        success: false,
        error: error.message
      };
    }
  }
static async syncStudentToHistory(studentId, token = null) {
  try {
    console.log(`í´„ Syncing student ${studentId} to history...`);
    console.log(`í´‘ Token provided: ${token ? 'Yes' : 'No'}`);
    
    const student = await this.findById(studentId);
    if (!student) {
      throw new Error('Student not found');
    }

    const courses = await this.findCourses(studentId);
    console.log(`í³š Found ${courses.length} courses for student`);

    if (courses.length === 0) {
      console.log('âš ï¸ No courses to sync');
      return { 
        synced: 0,
        student: student.name,
        success: true,
        message: 'No courses to sync'
      };
    }

    // Format courses for history
    const formattedCourses = courses.map(course => {
      let enrollmentDate = course.enrollment_date;
      if (enrollmentDate) {
        if (enrollmentDate instanceof Date) {
          enrollmentDate = enrollmentDate.toISOString().split('T')[0];
        } else if (typeof enrollmentDate === 'string') {
          enrollmentDate = enrollmentDate.split('T')[0];
          if (enrollmentDate.length > 10) {
            enrollmentDate = enrollmentDate.substring(0, 10);
          }
        }
      } else {
        enrollmentDate = new Date().toISOString().split('T')[0];
      }
      
      return {
        courseDbId: course.course_id,
        courseId: course.course_code,
        name: course.course_name,
        credits: course.credits,
        semester: course.semester,
        enrollmentYear: course.enrollment_year,
        enrollmentDate: enrollmentDate,
        status: course.status,
        grade: course.grade,
        score: course.score
      };
    });

    console.log(`í³¤ Sending ${formattedCourses.length} courses to history service`);
    
    const result = await HistoryClient.addBulkEnrollments(
      student.id,
      student.name,
      student.email,
      formattedCourses,
      token
    );

    if (result) {
      console.log(`âœ… Successfully synced ${formattedCourses.length} courses`);
      return { 
        synced: formattedCourses.length,
        student: student.name,
        success: true
      };
    } else {
      console.log('âŒ HistoryClient returned null');
      return { 
        synced: 0,
        student: student.name,
        success: false,
        message: 'HistoryClient returned null'
      };
    }
  } catch (error) {
    console.error('âŒ Error syncing student to history:', error);
    return { 
      synced: 0,
      student: '',
      success: false,
      error: error.message
    };
  }
}
  // ==================== STATISTICS ====================

  static async getStatistics() {
    const [total] = await pool.execute('SELECT COUNT(*) as total FROM students');
    
    const [byDepartment] = await pool.execute(`
      SELECT 
        department,
        COUNT(*) as total,
        SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active,
        SUM(CASE WHEN status = 'inactive' THEN 1 ELSE 0 END) as inactive,
        SUM(CASE WHEN status = 'on-leave' THEN 1 ELSE 0 END) as on_leave,
        SUM(CASE WHEN status = 'graduated' THEN 1 ELSE 0 END) as graduated
      FROM students
      WHERE department IS NOT NULL
      GROUP BY department
    `);
    
    const [byStatus] = await pool.execute(`
      SELECT 
        status,
        COUNT(*) as count
      FROM students
      GROUP BY status
    `);

    // Get enrollment statistics
    const [enrollmentStats] = await pool.execute(`
      SELECT 
        COUNT(DISTINCT student_id) as students_with_courses,
        COUNT(*) as total_enrollments,
        SUM(CASE WHEN status = 'enrolled' THEN 1 ELSE 0 END) as active_enrollments,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_courses,
        SUM(CASE WHEN status = 'dropped' THEN 1 ELSE 0 END) as dropped_courses
      FROM student_courses
    `);

    return {
      total: total[0].total,
      byDepartment: byDepartment.reduce((acc, dept) => {
        acc[dept.department] = {
          total: dept.total,
          active: dept.active,
          inactive: dept.inactive,
          onLeave: dept.on_leave,
          graduated: dept.graduated
        };
        return acc;
      }, {}),
      byStatus: byStatus.reduce((acc, status) => {
        acc[status.status] = status.count;
        return acc;
      }, {}),
      enrollments: {
        studentsWithCourses: enrollmentStats[0].students_with_courses || 0,
        total: enrollmentStats[0].total_enrollments || 0,
        active: enrollmentStats[0].active_enrollments || 0,
        completed: enrollmentStats[0].completed_courses || 0,
        dropped: enrollmentStats[0].dropped_courses || 0
      }
    };
  }

  // ==================== COURSE HISTORY METHODS ====================

  static async getCourseHistory(studentId, filters = {}) {
    let query = `
      SELECT * FROM student_courses
      WHERE student_id = ?
    `;
    const params = [studentId];

    if (filters.status && filters.status !== 'all') {
      query += ' AND status = ?';
      params.push(filters.status);
    }

    if (filters.year && filters.year !== 'all') {
      query += ' AND enrollment_year = ?';
      params.push(filters.year);
    }

    if (filters.semester && filters.semester !== 'all') {
      query += ' AND semester = ?';
      params.push(filters.semester);
    }

    if (filters.search) {
      query += ` AND (
        course_name LIKE ? OR 
        course_code LIKE ?
      )`;
      const searchTerm = `%${filters.search}%`;
      params.push(searchTerm, searchTerm);
    }

    query += ' ORDER BY enrollment_year DESC, semester DESC, created_at DESC';

    const [rows] = await pool.execute(query, params);
    return rows;
  }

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

    const stats = rows[0] || {};
    return {
      total_courses: stats.total_courses || 0,
      completed_courses: stats.completed_courses || 0,
      current_courses: stats.current_courses || 0,
      dropped_courses: stats.dropped_courses || 0,
      total_credits: stats.total_credits || 0,
      completed_credits: stats.completed_credits || 0,
      current_credits: stats.current_credits || 0
    };
  }

  static async getAvailableYears(studentId) {
    const [rows] = await pool.execute(
      'SELECT DISTINCT enrollment_year FROM student_courses WHERE student_id = ? ORDER BY enrollment_year DESC',
      [studentId]
    );
    return rows.map(r => r.enrollment_year);
  }
}

module.exports = Student;

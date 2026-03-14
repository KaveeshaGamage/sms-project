// backend/services/history-service/models/CourseHistory.js
const pool = require('../db.config');

class CourseHistory {
  static async addEnrollment(data) {
    const {
      studentId, studentName, studentEmail,
      courseId, courseCode, courseName, credits,
      semester, enrollmentYear, enrollmentDate, status = 'enrolled'
    } = data;

    // Log the incoming data for debugging
    console.log('📝 Adding enrollment with data:', {
      studentId, studentName, studentEmail,
      courseId, courseCode, courseName, credits,
      semester, enrollmentYear, enrollmentDate, status
    });

    // Replace undefined with null for all values
    const queryData = [
      studentId ?? null,
      studentName ?? null,
      studentEmail ?? null,
      courseId ?? null,
      courseCode ?? null,
      courseName ?? null,
      credits ?? null,
      semester ?? null,
      enrollmentYear ?? null,
      enrollmentDate ?? null,
      status ?? 'enrolled'
    ];

    // Check for any remaining undefined values
    if (queryData.some(value => value === undefined)) {
      console.error('❌ Found undefined value in query data:', queryData);
      throw new Error('Cannot insert undefined values into database');
    }

    const [result] = await pool.execute(
      `INSERT INTO course_history (
        student_id, student_name, student_email,
        course_id, course_code, course_name, credits,
        semester, enrollment_year, enrollment_date, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      queryData
    );

    // Update student summary
    await this.updateStudentSummary(studentId, studentName, studentEmail);

    return result.insertId;
  }

  static async addMultipleEnrollments(studentId, studentName, studentEmail, courses) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      for (const course of courses) {
        // Replace undefined with null for all values
        const queryData = [
          studentId ?? null,
          studentName ?? null,
          studentEmail ?? null,
          (course.courseDbId || course.id) ?? null,
          course.courseId ?? null,
          course.name ?? null,
          course.credits ?? null,
          course.semester ?? null,
          course.enrollmentYear || new Date().getFullYear(),
          course.enrollmentDate || new Date().toISOString().split('T')[0],
          'enrolled'
        ];

        await connection.execute(
          `INSERT INTO course_history (
            student_id, student_name, student_email,
            course_id, course_code, course_name, credits,
            semester, enrollment_year, enrollment_date, status
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          queryData
        );
      }

      // Update student summary
      await this.updateStudentSummary(studentId, studentName, studentEmail, connection);

      await connection.commit();
      return true;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  static async updateStudentSummary(studentId, studentName, studentEmail, connection = null) {
    const execute = connection ? connection.execute.bind(connection) : pool.execute.bind(pool);

    const [stats] = await execute(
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

    const summary = stats[0] || {};

    await execute(
      `INSERT INTO student_summary (
        student_id, student_name, student_email,
        total_courses, completed_courses, current_courses, dropped_courses,
        total_credits, completed_credits, current_credits
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        student_name = VALUES(student_name),
        student_email = VALUES(student_email),
        total_courses = VALUES(total_courses),
        completed_courses = VALUES(completed_courses),
        current_courses = VALUES(current_courses),
        dropped_courses = VALUES(dropped_courses),
        total_credits = VALUES(total_credits),
        completed_credits = VALUES(completed_credits),
        current_credits = VALUES(current_credits)`,
      [
        studentId ?? null,
        studentName ?? null,
        studentEmail ?? null,
        summary.total_courses || 0,
        summary.completed_courses || 0,
        summary.current_courses || 0,
        summary.dropped_courses || 0,
        summary.total_credits || 0,
        summary.completed_credits || 0,
        summary.current_credits || 0
      ]
    );
  }

  static async getStudentHistory(studentId, filters = {}) {
    let query = `
      SELECT * FROM course_history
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

  static async getStudentSummary(studentId) {
    const [rows] = await pool.execute(
      'SELECT * FROM student_summary WHERE student_id = ?',
      [studentId]
    );
    return rows[0] || null;
  }

  static async getAvailableYears(studentId) {
    const [rows] = await pool.execute(
      'SELECT DISTINCT enrollment_year FROM course_history WHERE student_id = ? ORDER BY enrollment_year DESC',
      [studentId]
    );
    return rows.map(r => r.enrollment_year);
  }

  static async updateCourseStatus(studentId, courseId, status, grade = null, score = null) {
    let query = 'UPDATE course_history SET status = ?';
    const params = [status];

    if (grade !== undefined && grade !== null) {
      query += ', grade = ?';
      params.push(grade);
    }

    if (score !== undefined && score !== null) {
      query += ', score = ?';
      params.push(score);
    }

    query += ' WHERE student_id = ? AND course_id = ?';
    params.push(studentId, courseId);

    const [result] = await pool.execute(query, params);

    if (result.affectedRows > 0) {
      // Get student info to update summary
      const [studentInfo] = await pool.execute(
        'SELECT student_name, student_email FROM course_history WHERE student_id = ? LIMIT 1',
        [studentId]
      );
      
      if (studentInfo[0]) {
        await this.updateStudentSummary(
          studentId, 
          studentInfo[0].student_name, 
          studentInfo[0].student_email
        );
      }
    }

    return result.affectedRows > 0;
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
      FROM course_history
      WHERE student_id = ?`,
      [studentId]
    );

    // Convert null values to 0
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
}

module.exports = CourseHistory;
// backend/services/course-service/models/Course.js
const mysql = require('mysql2/promise');
const pool = require('../db.config');

// Create student database connection pool directly
let studentPool;

async function initializeStudentPool() {
  try {
    console.log('🔌 Initializing student database connection...');
    
    // Get student database connection details from environment variables
    const studentDbConfig = {
      host: process.env.COURSE_DB_HOST || 'mysql-student',
      user: process.env.COURSE_DB_USER || 'root',
      password: process.env.COURSE_DB_PASSWORD || 'Kaveesha@11',
      database: process.env.COURSE_DB_NAME || 'student_db',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    };
    
    console.log('📊 Student DB Config:', {
      host: studentDbConfig.host,
      user: studentDbConfig.user,
      database: studentDbConfig.database,
      // password hidden for security
    });
    
    // Create the pool
    studentPool = mysql.createPool(studentDbConfig);
    
    // Test the connection
    const [result] = await studentPool.execute('SELECT 1 as connection_test');
    console.log('✅ Student database connection successful!', result);
    
    // List available tables in student_db
    try {
      const [tables] = await studentPool.execute('SHOW TABLES');
      console.log('📋 Tables in student_db:', tables.map(t => Object.values(t)[0]));
    } catch (tableError) {
      console.log('Could not list tables:', tableError.message);
    }
    
  } catch (error) {
    console.error('❌ Failed to connect to student database:', error.message);
    console.error('Please check:');
    console.error('1. MySQL student container is running');
    console.error('2. Environment variables are correct');
    console.error('3. Network connectivity between services');
    
    // Create a mock studentPool that returns empty results instead of crashing
    studentPool = {
      async execute(query, params) {
        console.log('⚠️ Using mock student database (connection failed)');
        console.log('Query:', query);
        console.log('Params:', params);
        return [[]];
      }
    };
  }
}

// Initialize the connection
initializeStudentPool();

class Course {
  // ==================== BASIC CRUD OPERATIONS ====================

  /**
   * Find course by ID (with participant count)
   */
  static async findById(id) {
    try {
      const [rows] = await pool.execute(
        'SELECT * FROM courses WHERE id = ?',
        [id]
      );
      
      if (rows.length === 0) return null;
      
      const course = rows[0];
      
      // Get fresh participant count with error handling
      let participantCount = 0;
      try {
        participantCount = await this.getParticipantCount(course.course_id);
      } catch (error) {
        console.error(`Error getting participant count for course ${id}:`, error.message);
      }
      
      // Transform snake_case to camelCase
      return {
        id: course.id,
        courseId: course.course_id,
        name: course.name,
        description: course.description,
        department: course.department,
        category: course.category,
        lecturer: course.lecturer,
        credits: course.credits,
        courseDays: course.course_days,
        courseTime: course.course_time,
        venue: course.venue,
        status: course.status,
        participants: participantCount,
        createdAt: course.created_at,
        updatedAt: course.updated_at
      };
    } catch (error) {
      console.error('Error in findById:', error);
      throw error;
    }
  }

  /**
   * Find course by course_id (code)
   */
  static async findByCourseId(courseId) {
    try {
      const [rows] = await pool.execute(
        'SELECT * FROM courses WHERE course_id = ?',
        [courseId]
      );
      
      if (rows.length === 0) return null;
      
      const course = rows[0];
      
      return {
        id: course.id,
        courseId: course.course_id,
        name: course.name,
        description: course.description,
        department: course.department,
        category: course.category,
        lecturer: course.lecturer,
        credits: course.credits,
        courseDays: course.course_days,
        courseTime: course.course_time,
        venue: course.venue,
        status: course.status,
        participants: course.participants,
        createdAt: course.created_at,
        updatedAt: course.updated_at
      };
    } catch (error) {
      console.error('Error in findByCourseId:', error);
      throw error;
    }
  }

  /**
   * Find all courses with filters
   */
  static async findAll(filters = {}) {
    try {
      let query = 'SELECT * FROM courses WHERE 1=1';
      const params = [];

      if (filters.department && filters.department !== 'all') {
        query += ' AND department = ?';
        params.push(filters.department);
      }

      if (filters.category && filters.category !== 'all') {
        query += ' AND category = ?';
        params.push(filters.category);
      }

      if (filters.status && filters.status !== 'all') {
        query += ' AND status = ?';
        params.push(filters.status);
      }

      if (filters.search) {
        query += ' AND (name LIKE ? OR course_id LIKE ? OR lecturer LIKE ? OR department LIKE ?)';
        const searchTerm = `%${filters.search}%`;
        params.push(searchTerm, searchTerm, searchTerm, searchTerm);
      }

      query += ' ORDER BY department, name';

      const [rows] = await pool.execute(query, params);
      
      // Get enrollment counts for each course
      const coursesWithCounts = await Promise.all(
        rows.map(async (course) => {
          let count = 0;
          try {
            count = await this.getParticipantCount(course.course_id);
          } catch (error) {
            console.error(`Error getting count for course ${course.course_id}:`, error.message);
          }
          return {
            id: course.id,
            courseId: course.course_id,
            name: course.name,
            description: course.description,
            department: course.department,
            category: course.category,
            lecturer: course.lecturer,
            credits: course.credits,
            courseDays: course.course_days,
            courseTime: course.course_time,
            venue: course.venue,
            status: course.status,
            participants: count,
            createdAt: course.created_at,
            updatedAt: course.updated_at
          };
        })
      );
      
      return coursesWithCounts;
    } catch (error) {
      console.error('Error in findAll:', error);
      throw error;
    }
  }

  /**
   * Get all courses for dropdown (id and name only)
   */
  static async getAllForDropdown() {
    try {
      const [rows] = await pool.execute(
        'SELECT id, course_id, name, department, credits, participants FROM courses WHERE status = "active" ORDER BY name'
      );
      
      // Get fresh enrollment counts
      const coursesWithCounts = await Promise.all(
        rows.map(async (row) => {
          let count = 0;
          try {
            count = await this.getParticipantCount(row.course_id);
          } catch (error) {
            console.error(`Error getting count for dropdown course ${row.course_id}:`, error.message);
          }
          return {
            id: row.id,
            courseId: row.course_id,
            name: row.name,
            department: row.department,
            credits: row.credits,
            enrolledCount: count
          };
        })
      );
      
      return coursesWithCounts;
    } catch (error) {
      console.error('Error in getAllForDropdown:', error);
      throw error;
    }
  }

  /**
   * Get unique categories
   */
  static async getCategories() {
    try {
      const [rows] = await pool.execute(
        'SELECT DISTINCT category FROM courses WHERE category IS NOT NULL ORDER BY category'
      );
      return rows.map(row => row.category);
    } catch (error) {
      console.error('Error in getCategories:', error);
      throw error;
    }
  }

  /**
   * Get unique departments
   */
  static async getDepartments() {
    try {
      const [rows] = await pool.execute(
        'SELECT DISTINCT department FROM courses WHERE department IS NOT NULL ORDER BY department'
      );
      return rows.map(row => row.department);
    } catch (error) {
      console.error('Error in getDepartments:', error);
      throw error;
    }
  }

  // ==================== ENROLLMENT METHODS ====================

  /**
   * Get participant count for a course from student_db
   */
  static async getParticipantCount(courseCode) {
    try {
      console.log(`📊 Getting participant count for course code: ${courseCode}`);
      
      // Try by course_code first
      const [rows] = await studentPool.execute(
        'SELECT COUNT(*) as count FROM student_courses WHERE course_code = ? AND status = "enrolled"',
        [courseCode]
      );
      
      console.log(`📊 Participant count result: ${rows[0].count}`);
      return rows[0].count;
    } catch (error) {
      console.error('❌ Error in getParticipantCount:', error.message);
      
      // Try alternative query with course_id
      try {
        console.log(`🔄 Trying alternative query with course_id for: ${courseCode}`);
        const [rows] = await studentPool.execute(
          'SELECT COUNT(*) as count FROM student_courses WHERE course_id = ? AND status = "enrolled"',
          [courseCode]
        );
        return rows[0].count;
      } catch (err) {
        console.error('❌ Alternative query also failed:', err.message);
        return 0;
      }
    }
  }

  /**
   * Get enrolled students for a course
   */
  static async getEnrolledStudents(identifier) {
    try {
      // Try as course_id first
      let [rows] = await studentPool.execute(
        `SELECT 
           s.id,
           s.student_id,
           s.first_name,
           s.last_name,
           CONCAT(s.first_name, ' ', s.last_name) as full_name,
           s.email,
           s.phone,
           s.department,
           s.faculty,
           sc.semester,
           sc.enrollment_date,
           sc.status,
           sc.grade,
           sc.score,
           sc.course_id,
           sc.course_code
         FROM students s
         JOIN student_courses sc ON s.id = sc.student_id
         WHERE sc.course_id = ? AND sc.status = 'enrolled'
         ORDER BY s.last_name, s.first_name`,
        [identifier]
      );
      
      if (rows.length === 0) {
        // Try as course_code
        [rows] = await studentPool.execute(
          `SELECT 
             s.id,
             s.student_id,
             s.first_name,
             s.last_name,
             CONCAT(s.first_name, ' ', s.last_name) as full_name,
             s.email,
             s.phone,
             s.department,
             s.faculty,
             sc.semester,
             sc.enrollment_date,
             sc.status,
             sc.grade,
             sc.score,
             sc.course_id,
             sc.course_code
           FROM students s
           JOIN student_courses sc ON s.id = sc.student_id
           WHERE sc.course_code = ? AND sc.status = 'enrolled'
           ORDER BY s.last_name, s.first_name`,
          [identifier]
        );
      }
      
      return rows;
    } catch (error) {
      console.error('Error getting enrolled students:', error);
      return [];
    }
  }

  /**
   * Get multiple participant counts for several courses
   */
  static async getMultipleParticipantCounts(courseIds) {
    try {
      if (!courseIds.length) return {};
      
      const placeholders = courseIds.map(() => '?').join(',');
      const [rows] = await studentPool.execute(
        `SELECT course_id, COUNT(*) as count 
         FROM student_courses 
         WHERE course_id IN (${placeholders}) AND status = 'enrolled'
         GROUP BY course_id`,
        courseIds
      );
      
      const counts = {};
      rows.forEach(row => {
        counts[row.course_id] = row.count;
      });
      
      return counts;
    } catch (error) {
      console.error('Error getting multiple participant counts:', error);
      return {};
    }
  }

  /**
   * Update participant count for a course
   */
  static async updateParticipantCount(courseId, courseCode, count = null) {
    try {
      if (count === null) {
        count = await this.getParticipantCount(courseCode || courseId);
      }
      
      await pool.execute(
        'UPDATE courses SET participants = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [count, courseId]
      );
      
      return count;
    } catch (error) {
      console.error('Error updating participant count:', error);
      return 0;
    }
  }

  /**
   * Sync all participant counts for all courses
   */
  static async syncAllParticipantCounts() {
    try {
      const [courses] = await pool.execute('SELECT id, course_id FROM courses');
      
      const results = [];
      
      for (const course of courses) {
        const count = await this.getParticipantCount(course.course_id);
        await this.updateParticipantCount(course.id, course.course_id, count);
        results.push({ courseId: course.course_id, count });
      }
      
      return {
        total: courses.length,
        updated: results.length,
        details: results
      };
    } catch (error) {
      console.error('Error syncing participant counts:', error);
      throw error;
    }
  }

  /**
   * Find course with enrolled students
   */
  static async findWithEnrollments(id) {
    try {
      console.log(`📚 Fetching course with students for ID: ${id}`);
      
      // Get course details from course_db
      const [courseRows] = await pool.execute(
        'SELECT * FROM courses WHERE id = ?',
        [id]
      );
      
      if (courseRows.length === 0) {
        console.log(`❌ Course not found with ID: ${id}`);
        return null;
      }
      
      const course = courseRows[0];
      console.log(`✅ Course found: ${course.name}`);
      
      let studentRows = [];
      let matchMethod = 'none';
      
      // Try multiple methods to find enrolled students
      const searchMethods = [
        { type: 'course_id', value: course.course_id },
        { type: 'course_code', value: course.course_id },
        { type: 'numeric_id', value: course.id.toString() }
      ];
      
      for (const method of searchMethods) {
        if (studentRows.length > 0) break;
        
        try {
          console.log(`🔍 Trying to match by ${method.type}: ${method.value}`);
          
          let query;
          if (method.type === 'numeric_id') {
            query = `SELECT 
               s.id,
               s.student_id as studentId,
               s.first_name,
               s.last_name,
               CONCAT(s.first_name, ' ', s.last_name) as name,
               s.email,
               s.phone,
               s.department,
               s.faculty,
               s.semester,
               s.enrollment_year,
               s.previous_gpa,
               s.status as student_status,
               sc.enrollment_date,
               sc.status as enrollment_status,
               sc.semester as enrolled_semester,
               sc.credits as enrolled_credits,
               sc.course_code,
               sc.course_id as sc_course_id,
               sc.grade,
               sc.score
             FROM students s
             INNER JOIN student_courses sc ON s.id = sc.student_id
             WHERE sc.course_id = ? AND sc.status = 'enrolled'
             ORDER BY s.last_name, s.first_name`;
          } else {
            query = `SELECT 
               s.id,
               s.student_id as studentId,
               s.first_name,
               s.last_name,
               CONCAT(s.first_name, ' ', s.last_name) as name,
               s.email,
               s.phone,
               s.department,
               s.faculty,
               s.semester,
               s.enrollment_year,
               s.previous_gpa,
               s.status as student_status,
               sc.enrollment_date,
               sc.status as enrollment_status,
               sc.semester as enrolled_semester,
               sc.credits as enrolled_credits,
               sc.course_code,
               sc.course_id as sc_course_id,
               sc.grade,
               sc.score
             FROM students s
             INNER JOIN student_courses sc ON s.id = sc.student_id
             WHERE sc.${method.type} = ? AND sc.status = 'enrolled'
             ORDER BY s.last_name, s.first_name`;
          }
          
          const [rows] = await studentPool.execute(query, [method.value]);
          
          if (rows.length > 0) {
            studentRows = rows;
            matchMethod = method.type;
            console.log(`✅ Found ${studentRows.length} students using ${method.type}: ${method.value}`);
          }
        } catch (error) {
          console.log(`❌ Error matching by ${method.type}:`, error.message);
        }
      }
      
      // Get fresh participant count
      const participantCount = studentRows.length;
      console.log(`📊 Participant count: ${participantCount}`);
      
      // Update participants column if needed
      if (course.participants !== participantCount) {
        try {
          await pool.execute(
            'UPDATE courses SET participants = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [participantCount, course.id]
          );
          console.log(`✅ Updated participants count in database`);
        } catch (updateErr) {
          console.error('❌ Error updating participant count:', updateErr);
        }
      }
      
      // Transform the data
      const result = {
        id: course.id,
        courseId: course.course_id,
        name: course.name,
        description: course.description,
        department: course.department,
        category: course.category,
        lecturer: course.lecturer,
        credits: course.credits,
        courseDays: course.course_days,
        courseTime: course.course_time,
        venue: course.venue,
        status: course.status,
        participants: participantCount,
        createdAt: course.created_at,
        updatedAt: course.updated_at,
        enrolledStudents: studentRows.map(student => ({
          id: student.id,
          studentId: student.studentId,
          firstName: student.first_name,
          lastName: student.last_name,
          name: student.name,
          email: student.email,
          phone: student.phone,
          department: student.department,
          faculty: student.faculty,
          semester: student.semester,
          enrollmentYear: student.enrollment_year,
          previousGpa: student.previous_gpa,
          status: student.student_status,
          enrollmentDate: student.enrollment_date,
          enrollmentStatus: student.enrollment_status,
          enrolledSemester: student.enrolled_semester,
          enrolledCredits: student.enrolled_credits,
          grade: student.grade,
          score: student.score
        })),
        _debug: {
          matchMethod,
          courseId: course.id,
          courseCode: course.course_id,
          studentCount: studentRows.length
        }
      };
      
      console.log(`✅ Successfully retrieved course with ${result.enrolledStudents.length} students`);
      return result;
      
    } catch (error) {
      console.error('❌ Error in findWithEnrollments:', error);
      throw error;
    }
  }

  // ==================== COURSE STATISTICS ====================

  /**
   * Get course statistics
   */
  static async getStatistics() {
    try {
      // Total courses
      const [totalRows] = await pool.execute('SELECT COUNT(*) as total FROM courses');
      
      // Active courses
      const [activeRows] = await pool.execute('SELECT COUNT(*) as active FROM courses WHERE status = "active"');
      
      // Inactive courses
      const [inactiveRows] = await pool.execute('SELECT COUNT(*) as inactive FROM courses WHERE status = "inactive"');
      
      // Total participants across all courses
      const [participantRows] = await pool.execute('SELECT SUM(participants) as total FROM courses');
      
      // Total credits
      const [totalCredits] = await pool.execute('SELECT SUM(credits) as total FROM courses WHERE status = "active"');
      
      // Courses by department
      const [deptRows] = await pool.execute(
        'SELECT department, COUNT(*) as count FROM courses GROUP BY department'
      );
      
      return {
        totalCourses: totalRows[0].total,
        activeCourses: activeRows[0].active,
        inactiveCourses: inactiveRows[0].inactive,
        totalParticipants: participantRows[0].total || 0,
        totalCredits: totalCredits[0].total || 0,
        coursesByDepartment: deptRows
      };
    } catch (error) {
      console.error('Error getting statistics:', error);
      throw error;
    }
  }

  /**
   * Get course enrollment statistics
   */
  static async getCourseEnrollmentStats(courseId) {
    try {
      const [rows] = await studentPool.execute(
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
    } catch (error) {
      console.error('Error getting course enrollment stats:', error);
      return [];
    }
  }

  // ==================== COURSE MANAGEMENT ====================

  /**
   * Create new course
   */
  static async create(courseData) {
    const {
      courseId,
      name,
      description,
      department,
      category,
      lecturer,
      credits,
      date,
      time,
      courseDays,
      courseTime,
      venue,
      status = 'active'
    } = courseData;

    // Use either date/time or courseDays/courseTime
    const days = date || courseDays || null;
    const times = time || courseTime || null;

    const [result] = await pool.execute(
      `INSERT INTO courses (
        course_id, name, description, department, category,
        lecturer, credits, course_days, course_time, venue, status, participants
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      [
        courseId, name, description, department, category,
        lecturer, credits, days, times, venue, status
      ]
    );

    return result.insertId;
  }

  /**
   * Update course
   */
  static async update(id, courseData) {
    const {
      courseId,
      name,
      description,
      department,
      category,
      lecturer,
      credits,
      date,
      time,
      courseDays,
      courseTime,
      venue,
      status
    } = courseData;

    // Use either date/time or courseDays/courseTime
    const days = date || courseDays || null;
    const times = time || courseTime || null;

    const [result] = await pool.execute(
      `UPDATE courses SET
        course_id = ?, name = ?, description = ?, department = ?, category = ?,
        lecturer = ?, credits = ?, course_days = ?, course_time = ?, venue = ?, status = ?
      WHERE id = ?`,
      [
        courseId, name, description, department, category,
        lecturer, credits, days, times, venue, status,
        id
      ]
    );

    return result.affectedRows > 0;
  }

  /**
   * Delete course
   */
  static async delete(id) {
    const [result] = await pool.execute('DELETE FROM courses WHERE id = ?', [id]);
    return result.affectedRows > 0;
  }
}

module.exports = Course;
// backend/services/student-service/utils/historyClient.js
const axios = require('axios');

// Use gateway URL instead of direct history service
const GATEWAY_URL = 'http://localhost:5000';
const HISTORY_API = `${GATEWAY_URL}/api/course-history`;

class HistoryClient {
  /**
   * Add a single enrollment to history service
   */
  static async addEnrollment(data, token = null) {
    try {
      const url = `${HISTORY_API}/enrollment`;
      console.log(`📤 HistoryClient: Adding enrollment at ${url}`);

      const headers = {};
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const response = await axios.post(url, {
        studentId: data.studentId,
        studentName: data.studentName,
        studentEmail: data.studentEmail,
        courseId: data.courseId,
        courseCode: data.courseCode,
        courseName: data.courseName,
        credits: data.credits,
        semester: data.semester,
        enrollmentYear: data.enrollmentYear || new Date().getFullYear(),
        enrollmentDate: data.enrollmentDate || new Date().toISOString().split('T')[0],
        status: data.status || 'enrolled',
        grade: data.grade,
        score: data.score
      }, { headers });

      console.log('✅ HistoryClient: Enrollment added successfully');
      return response.data;
    } catch (error) {
      console.error('❌ HistoryClient: Failed to add enrollment:', error.message);
      if (error.response) {
        console.error('   Status:', error.response.status);
        console.error('   Data:', error.response.data);
      }
      return null;
    }
  }

  /**
   * Add multiple enrollments to history service
   */
  static async addBulkEnrollments(studentId, studentName, studentEmail, courses, token = null) {
    try {
      const url = `${HISTORY_API}/enrollments/bulk`;
      console.log(`📤 HistoryClient: Bulk adding ${courses.length} enrollments at ${url}`);

      const headers = {};
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const response = await axios.post(url, {
        studentId,
        studentName,
        studentEmail,
        courses: courses.map(c => ({
          courseDbId: c.courseDbId || c.id,
          courseId: c.courseId,
          name: c.name,
          credits: c.credits,
          semester: c.semester,
          enrollmentYear: c.enrollmentYear || new Date().getFullYear(),
          enrollmentDate: c.enrollmentDate || new Date().toISOString().split('T')[0],
          status: c.status || 'enrolled',
          grade: c.grade,
          score: c.score
        }))
      }, { headers });

      console.log(`✅ HistoryClient: Successfully added ${courses.length} enrollments`);
      return response.data;
    } catch (error) {
      console.error('❌ HistoryClient: Failed to bulk add enrollments:', error.message);
      if (error.response) {
        console.error('   Status:', error.response.status);
        console.error('   Data:', error.response.data);
      }
      return null;
    }
  }

  /**
   * Update course status in history service
   */
  static async updateCourseStatus(studentId, courseId, status, grade = null, score = null, token = null) {
    try {
      const url = `${HISTORY_API}/enrollment/${studentId}/${courseId}`;
      console.log(`📤 HistoryClient: Updating course status at ${url}`);

      const headers = {};
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const response = await axios.put(url, {
        status,
        grade,
        score
      }, { headers });

      console.log(`✅ HistoryClient: Course status updated to ${status}`);
      return response.data;
    } catch (error) {
      console.error('❌ HistoryClient: Failed to update course status:', error.message);
      if (error.response) {
        console.error('   Status:', error.response.status);
        console.error('   Data:', error.response.data);
      }
      return null;
    }
  }

  /**
   * Get course history for a student
   */
  static async getStudentHistory(studentId, token = null) {
    try {
      const url = `${HISTORY_API}/student/${studentId}`;
      console.log(`📤 HistoryClient: Fetching history for student ${studentId}`);

      const headers = {};
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const response = await axios.get(url, { headers });
      console.log(`✅ HistoryClient: Retrieved history for student ${studentId}`);
      return response.data;
    } catch (error) {
      console.error('❌ HistoryClient: Failed to get student history:', error.message);
      return null;
    }
  }
}

module.exports = HistoryClient;
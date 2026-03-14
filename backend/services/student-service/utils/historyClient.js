// backend/services/student-service/utils/historyClient.js
const axios = require('axios');

// Use gateway URL instead of direct history service
const GATEWAY_URL = process.env.GATEWAY_URL || 'http://localhost:5000';
const HISTORY_API = `${GATEWAY_URL}/api/course-history`;

class HistoryClient {
  /**
   * Add a single enrollment to history service
   */
  static async addEnrollment(data, token = null) {
    try {
      const url = `${HISTORY_API}/enrollment`;
      console.log(`📤 HistoryClient: Adding enrollment at ${url}`);
      console.log(`📤 HistoryClient: Token present: ${!!token}`);
      console.log(`📤 HistoryClient: Student: ${data.studentName} (${data.studentId})`);
      console.log(`📤 HistoryClient: Course: ${data.courseCode} - ${data.courseName}`);

      const headers = {};
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      // Ensure all required fields are present
      const payload = {
        studentId: data.studentId,
        studentName: data.studentName || '',
        studentEmail: data.studentEmail || '',
        courseId: data.courseId,
        courseCode: data.courseCode,
        courseName: data.courseName,
        credits: data.credits || 0,
        semester: data.semester || 1,
        enrollmentYear: data.enrollmentYear || new Date().getFullYear(),
        enrollmentDate: data.enrollmentDate || new Date().toISOString().split('T')[0],
        status: data.status || 'enrolled',
        grade: data.grade,
        score: data.score
      };

      console.log('📤 HistoryClient: Payload:', JSON.stringify(payload, null, 2));

      const response = await axios.post(url, payload, { headers });

      console.log('✅ HistoryClient: Enrollment added successfully');
      console.log('✅ HistoryClient: Response:', response.data);
      return response.data;
    } catch (error) {
      console.error('❌ HistoryClient: Failed to add enrollment:', error.message);
      if (error.response) {
        console.error('   Status:', error.response.status);
        console.error('   Status Text:', error.response.statusText);
        console.error('   Data:', error.response.data);
        console.error('   URL:', error.config?.url);
        console.error('   Method:', error.config?.method);
      } else if (error.request) {
        console.error('   No response received from server');
        console.error('   Request URL:', error.request._currentUrl || url);
      } else {
        console.error('   Error:', error.message);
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
      console.log(`📤 HistoryClient: Token present: ${!!token}`);
      console.log(`📤 HistoryClient: Student: ${studentName} (${studentId})`);

      const headers = {};
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      // Format courses for history service
      const formattedCourses = courses.map(c => {
        // Ensure enrollmentDate is in YYYY-MM-DD format
        let enrollmentDate = c.enrollmentDate;
        if (enrollmentDate) {
          if (enrollmentDate instanceof Date) {
            enrollmentDate = enrollmentDate.toISOString().split('T')[0];
          } else if (typeof enrollmentDate === 'string' && enrollmentDate.includes('T')) {
            enrollmentDate = enrollmentDate.split('T')[0];
          }
        } else {
          enrollmentDate = new Date().toISOString().split('T')[0];
        }

        return {
          courseDbId: c.courseDbId || c.id,
          courseId: c.courseId,
          name: c.name || c.courseName,
          credits: c.credits || 0,
          semester: c.semester || 1,
          enrollmentYear: c.enrollmentYear || new Date().getFullYear(),
          enrollmentDate: enrollmentDate,
          status: c.status || 'enrolled',
          grade: c.grade,
          score: c.score
        };
      });

      const payload = {
        studentId,
        studentName: studentName || '',
        studentEmail: studentEmail || '',
        courses: formattedCourses
      };

      console.log(`📤 HistoryClient: First course date: ${formattedCourses[0]?.enrollmentDate}`);
      console.log(`📤 HistoryClient: Total courses: ${formattedCourses.length}`);

      const response = await axios.post(url, payload, { headers });

      console.log(`✅ HistoryClient: Successfully added ${courses.length} enrollments`);
      console.log('✅ HistoryClient: Response:', response.data);
      return response.data;
    } catch (error) {
      console.error('❌ HistoryClient: Failed to bulk add enrollments:', error.message);
      if (error.response) {
        console.error('   Status:', error.response.status);
        console.error('   Status Text:', error.response.statusText);
        console.error('   Data:', error.response.data);
        console.error('   URL:', error.config?.url);
        console.error('   Method:', error.config?.method);
      } else if (error.request) {
        console.error('   No response received from server');
        console.error('   Request URL:', error.request._currentUrl || url);
      } else {
        console.error('   Error:', error.message);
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
      console.log(`📤 HistoryClient: Token present: ${!!token}`);
      console.log(`📤 HistoryClient: Status: ${status}, Grade: ${grade}, Score: ${score}`);

      const headers = {};
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const payload = {
        status,
        grade: grade || null,
        score: score || null
      };

      const response = await axios.put(url, payload, { headers });

      console.log(`✅ HistoryClient: Course status updated to ${status}`);
      console.log('✅ HistoryClient: Response:', response.data);
      return response.data;
    } catch (error) {
      console.error('❌ HistoryClient: Failed to update course status:', error.message);
      if (error.response) {
        console.error('   Status:', error.response.status);
        console.error('   Status Text:', error.response.statusText);
        console.error('   Data:', error.response.data);
        console.error('   URL:', error.config?.url);
      } else if (error.request) {
        console.error('   No response received from server');
        console.error('   Request URL:', error.request._currentUrl || url);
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
      console.log(`📤 HistoryClient: Fetching history for student ${studentId} at ${url}`);
      console.log(`📤 HistoryClient: Token present: ${!!token}`);

      const headers = {};
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const response = await axios.get(url, { headers });
      
      console.log(`✅ HistoryClient: Retrieved history for student ${studentId}`);
      console.log(`✅ HistoryClient: Found ${response.data.data?.history?.length || 0} courses`);
      return response.data;
    } catch (error) {
      console.error('❌ HistoryClient: Failed to get student history:', error.message);
      if (error.response) {
        console.error('   Status:', error.response.status);
        console.error('   Data:', error.response.data);
      }
      return null;
    }
  }

  /**
   * Delete enrollment from history service
   */
  static async deleteEnrollment(studentId, courseId, token = null) {
    try {
      const url = `${HISTORY_API}/enrollment/${studentId}/${courseId}`;
      console.log(`📤 HistoryClient: Deleting enrollment at ${url}`);
      console.log(`📤 HistoryClient: Token present: ${!!token}`);

      const headers = {};
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const response = await axios.delete(url, { headers });

      console.log(`✅ HistoryClient: Enrollment deleted successfully`);
      return response.data;
    } catch (error) {
      console.error('❌ HistoryClient: Failed to delete enrollment:', error.message);
      if (error.response) {
        console.error('   Status:', error.response.status);
        console.error('   Data:', error.response.data);
      }
      return null;
    }
  }

  /**
   * Check if history service is available
   */
  static async healthCheck() {
    try {
      const url = `${GATEWAY_URL}/api/course-history/health`;
      const response = await axios.get(url);
      return response.data;
    } catch (error) {
      console.error('❌ HistoryClient: Health check failed:', error.message);
      return null;
    }
  }
}

module.exports = HistoryClient;
const axios = require('axios');

const AUDIT_SERVICE_URL = 'http://localhost:5004/api/history/activities';

const auditLogger = {
  /**
   * Log an action to the audit system
   */
  log: async (req, action, description, metadata = {}) => {
    try {
      const token = req.headers?.authorization?.split(' ')[1];
      
      if (!token) {
        console.error('No token available for audit log');
        return;
      }

      const logData = {
        action,
        description,
        type: metadata.type || 'system',
        status: metadata.status || 'success',
        resourceId: metadata.resourceId,
        resourceType: metadata.resourceType,
        metadata: {
          ...metadata,
          timestamp: new Date().toISOString(),
          userAgent: req.headers['user-agent'],
          method: req.method,
          path: req.path,
          query: req.query,
          params: req.params
        }
      };

      // Send to audit service (don't await - fire and forget)
      axios.post(AUDIT_SERVICE_URL, logData, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }).catch(err => console.error('Audit log failed:', err.message));

      console.log(`✅ Audit log created: ${action} - ${description}`);
    } catch (error) {
      console.error('❌ Failed to create audit log:', error.message);
    }
  },

  /**
   * Log user login
   */
  logLogin: async (req, user, success = true) => {
    return auditLogger.log(
      req,
      'LOGIN',
      success ? `User ${user?.email || req.body?.email} logged in` : `Failed login attempt for ${req.body?.email}`,
      {
        type: 'auth',
        status: success ? 'success' : 'error',
        resourceId: user?.id,
        resourceType: 'user',
        email: user?.email || req.body?.email
      }
    );
  },

  /**
   * Log user logout
   */
  logLogout: async (req, user) => {
    return auditLogger.log(
      req,
      'LOGOUT',
      `User ${user.email} logged out`,
      {
        type: 'auth',
        resourceId: user.id,
        resourceType: 'user'
      }
    );
  },

  /**
   * Log create operation
   */
  logCreate: async (req, resourceType, resourceId, details) => {
    return auditLogger.log(
      req,
      'CREATE',
      `Created ${resourceType}: ${details.name || details.code || resourceId}`,
      {
        type: resourceType,
        resourceId,
        resourceType,
        metadata: details
      }
    );
  },

  /**
   * Log update operation
   */
  logUpdate: async (req, resourceType, resourceId, changes) => {
    return auditLogger.log(
      req,
      'UPDATE',
      `Updated ${resourceType}: ${resourceId}`,
      {
        type: resourceType,
        resourceId,
        resourceType,
        metadata: { changes }
      }
    );
  },

  /**
   * Log delete operation
   */
  logDelete: async (req, resourceType, resourceId, details) => {
    return auditLogger.log(
      req,
      'DELETE',
      `Deleted ${resourceType}: ${details.name || details.code || resourceId}`,
      {
        type: resourceType,
        resourceId,
        resourceType,
        metadata: details
      }
    );
  },

  /**
   * Log view operation
   */
  logView: async (req, resourceType, resourceId) => {
    return auditLogger.log(
      req,
      'VIEW',
      `Viewed ${resourceType}: ${resourceId}`,
      {
        type: resourceType,
        resourceId,
        resourceType
      }
    );
  },

  /**
   * Log export operation
   */
  logExport: async (req, resourceType, filters) => {
    return auditLogger.log(
      req,
      'EXPORT',
      `Exported ${resourceType} data`,
      {
        type: resourceType,
        metadata: { filters }
      }
    );
  },

  /**
   * Log enrollment operation
   */
  logEnrollment: async (req, studentId, courseId, courseCode, action = 'ENROLL') => {
    return auditLogger.log(
      req,
      action,
      `${action === 'ENROLL' ? 'Enrolled' : 'Unenrolled'} student ${studentId} in course ${courseCode}`,
      {
        type: 'enrollment',
        resourceId: `${studentId}-${courseId}`,
        resourceType: 'enrollment',
        metadata: { studentId, courseId, courseCode }
      }
    );
  },

  /**
   * Log error
   */
  logError: async (req, error, context) => {
    return auditLogger.log(
      req,
      'ERROR',
      error.message || 'System error',
      {
        type: 'system',
        status: 'error',
        metadata: {
          stack: error.stack,
          context
        }
      }
    );
  }
};

module.exports = auditLogger;
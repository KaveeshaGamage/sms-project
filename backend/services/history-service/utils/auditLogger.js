const ActivityLog = require('../models/ActivityLog');

class AuditLogger {
  /**
   * Log any activity
   */
  static async log(req, action, description, metadata = {}) {
    try {
      const token = req.headers.authorization?.split(' ')[1];
      let userId = null;
      let userEmail = null;

      if (token) {
        try {
          const decoded = jwt.verify(token, process.env.JWT_SECRET);
          userId = decoded.id;
          userEmail = decoded.email;
        } catch (err) {
          // Token invalid, use system user
          userEmail = 'system';
        }
      }

      return await ActivityLog.create({
        userId,
        user: userEmail || 'system',
        action,
        description,
        type: metadata.type || 'system',
        status: metadata.status || 'success',
        ipAddress: req.ip || req.connection.remoteAddress,
        userAgent: req.headers['user-agent'],
        resourceId: metadata.resourceId,
        resourceType: metadata.resourceType,
        metadata
      });
    } catch (error) {
      console.error('❌ Audit log error:', error);
      // Don't throw - logging should not break the main operation
    }
  }

  /**
   * Log user login
   */
  static async logLogin(req, user, success, metadata = {}) {
    const action = success ? 'LOGIN_SUCCESS' : 'LOGIN_FAILED';
    const description = success 
      ? `User ${user?.email || 'unknown'} logged in successfully`
      : `Failed login attempt for ${req.body?.email || 'unknown email'}`;
    
    return this.log(req, action, description, {
      type: 'auth',
      status: success ? 'success' : 'error',
      userId: user?.id,
      userEmail: user?.email,
      ...metadata
    });
  }

  /**
   * Log user logout
   */
  static async logLogout(req, user) {
    return this.log(req, 'LOGOUT', `User ${user?.email || 'unknown'} logged out`, {
      type: 'auth',
      userId: user?.id,
      userEmail: user?.email
    });
  }

  /**
   * Log CREATE operation
   */
  static async logCreate(req, resourceType, resourceId, details = {}) {
    const description = `${resourceType} created: ${details.name || resourceId}`;
    return this.log(req, 'CREATE', description, {
      type: resourceType,
      resourceId: String(resourceId),
      resourceType,
      ...details
    });
  }

  /**
   * Log UPDATE operation
   */
  static async logUpdate(req, resourceType, resourceId, changes = {}) {
    const description = `${resourceType} updated: ${resourceId}`;
    return this.log(req, 'UPDATE', description, {
      type: resourceType,
      resourceId: String(resourceId),
      resourceType,
      changes
    });
  }

  /**
   * Log DELETE operation
   */
  static async logDelete(req, resourceType, resourceId, details = {}) {
    const description = `${resourceType} deleted: ${details.name || resourceId}`;
    return this.log(req, 'DELETE', description, {
      type: resourceType,
      resourceId: String(resourceId),
      resourceType,
      ...details
    });
  }

  /**
   * Log VIEW operation
   */
  static async logView(req, resourceType, resourceId, details = {}) {
    const description = `${resourceType} viewed: ${resourceId}`;
    return this.log(req, 'VIEW', description, {
      type: resourceType,
      resourceId: String(resourceId),
      resourceType,
      ...details
    });
  }

  /**
   * Log EXPORT operation
   */
  static async logExport(req, resourceType, details = {}) {
    const description = `${resourceType} exported`;
    return this.log(req, 'EXPORT', description, {
      type: resourceType,
      ...details
    });
  }

  /**
   * Log ENROLLMENT operation
   */
  static async logEnrollment(req, enrollmentData) {
    const { studentId, studentName, courseId, courseCode, courseName, action } = enrollmentData;
    const description = `${action} student ${studentName || studentId} ${action === 'ENROLL' ? 'in' : 'from'} course ${courseCode}`;
    
    return this.log(req, action, description, {
      type: 'enrollment',
      resourceId: `${studentId}-${courseId}`,
      resourceType: 'enrollment',
      studentId,
      studentName,
      courseId,
      courseCode,
      courseName
    });
  }

  /**
   * Log ERROR
   */
  static async logError(req, error, metadata = {}) {
    return this.log(req, 'ERROR', error.message || 'An error occurred', {
      type: 'error',
      status: 'error',
      error: {
        message: error.message,
        stack: error.stack,
        ...metadata
      }
    });
  }

  /**
   * Log SYSTEM event
   */
  static async logSystem(req, action, description, metadata = {}) {
    return this.log(req, action, description, {
      type: 'system',
      ...metadata
    });
  }
}

module.exports = AuditLogger;
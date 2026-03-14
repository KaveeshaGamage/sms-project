// backend/shared/utils/auditLogger.js
const axios = require('axios');

class AuditLogger {
  /**
   * Log any activity via API call to history service
   */
  static async log(req, action, description, metadata = {}) {
    try {
      const token = req.headers?.authorization?.split(' ')[1];
      
      if (!token) {
        console.error('No token available for audit log');
        return null;
      }

      const GATEWAY_URL = process.env.GATEWAY_URL || 'http://api-gateway:5000';
      
      // Primary endpoint - course-history
      const AUDIT_API = `${GATEWAY_URL}/api/course-history/activities`;

      const logData = {
        action,
        description,
        type: metadata.type || 'system',
        status: metadata.status || 'success',
        resourceId: metadata.resourceId ? String(metadata.resourceId) : null,
        resourceType: metadata.resourceType,
        metadata: {
          ...metadata,
          timestamp: new Date().toISOString(),
          userAgent: req.headers['user-agent'],
          method: req.method,
          path: req.path,
          ip: req.ip || req.connection?.remoteAddress
        }
      };

      // Don't await - fire and forget to not block the main operation
      axios.post(AUDIT_API, logData, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }).then(response => {
        console.log(`✅ Audit log sent: ${action} - ${description}`);
      }).catch(err => {
        console.error('❌ Audit log failed:', err.message);
        if (err.response) {
          console.error('   Status:', err.response.status);
          console.error('   Data:', err.response.data);
        }
        
        // Try alternative endpoint if primary fails with 404
        if (err.response?.status === 404) {
          const altAuditApi = `${GATEWAY_URL}/api/history/activities`;
          axios.post(altAuditApi, logData, {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          }).then(altResponse => {
            console.log(`✅ Audit log sent via alternative endpoint: ${action} - ${description}`);
          }).catch(altErr => {
            console.error('❌ Alternative audit log also failed:', altErr.message);
          });
        }
      });

      return true;
    } catch (error) {
      console.error('❌ Audit log error:', error.message);
      return false;
    }
  }

  /**
   * Log system-level operation (from first file)
   */
  static async logSystem(req, action, description, metadata = {}) {
    return this.log(req, action, description, {
      type: 'system',
      ...metadata
    });
  }

  /**
   * Log user login
   */
  static async logLogin(req, user, success = true) {
    const action = success ? 'LOGIN' : 'LOGIN_FAILED';
    const description = success 
      ? `User ${user?.email || req.body?.email} logged in`
      : `Failed login attempt for ${req.body?.email || 'unknown'}`;
    
    return this.log(req, action, description, {
      type: 'auth',
      status: success ? 'success' : 'error',
      resourceId: user?.id,
      resourceType: 'user',
      email: user?.email || req.body?.email
    });
  }

  /**
   * Log user logout
   */
  static async logLogout(req, user) {
    return this.log(req, 'LOGOUT', `User ${user?.email} logged out`, {
      type: 'auth',
      resourceId: user?.id,
      resourceType: 'user'
    });
  }

  /**
   * Log CREATE operation
   */
  static async logCreate(req, resourceType, resourceId, details = {}) {
    const name = details.name || details.code || resourceId;
    return this.log(req, 'CREATE', `Created ${resourceType}: ${name}`, {
      type: resourceType,
      resourceId: String(resourceId),
      resourceType,
      metadata: details
    });
  }

  /**
   * Log UPDATE operation
   */
  static async logUpdate(req, resourceType, resourceId, changes = {}) {
    return this.log(req, 'UPDATE', `Updated ${resourceType}: ${resourceId}`, {
      type: resourceType,
      resourceId: String(resourceId),
      resourceType,
      metadata: { changes }
    });
  }

  /**
   * Log DELETE operation
   */
  static async logDelete(req, resourceType, resourceId, details = {}) {
    const name = details.name || details.code || resourceId;
    return this.log(req, 'DELETE', `Deleted ${resourceType}: ${name}`, {
      type: resourceType,
      resourceId: String(resourceId),
      resourceType,
      metadata: details
    });
  }

  /**
   * Log VIEW operation
   */
  static async logView(req, resourceType, resourceId) {
    return this.log(req, 'VIEW', `Viewed ${resourceType}: ${resourceId}`, {
      type: resourceType,
      resourceId: String(resourceId),
      resourceType
    });
  }

  /**
   * Log ENROLLMENT operation
   */
  static async logEnrollment(req, data) {
    const { studentId, studentName, courseId, courseCode, courseName, action = 'ENROLL' } = data;
    
    let description;
    switch(action) {
      case 'ENROLL':
        description = `Enrolled student ${studentName || studentId} in ${courseCode || courseName}`;
        break;
      case 'DROP':
        description = `Dropped student ${studentName || studentId} from ${courseCode || courseName}`;
        break;
      case 'COMPLETE':
        description = `Completed course ${courseCode || courseName} for student ${studentName || studentId}`;
        break;
      case 'BULK_ENROLL':
        description = `Bulk enrolled student ${studentName || studentId} in multiple courses`;
        break;
      default:
        description = `${action} student ${studentName || studentId} ${courseCode || courseName}`;
    }
    
    return this.log(req, action, description, {
      type: 'enrollment',
      resourceId: `${studentId}-${courseId || 'bulk'}`,
      resourceType: 'enrollment',
      metadata: {
        studentId,
        studentName,
        courseId,
        courseCode,
        courseName,
        ...data
      }
    });
  }

  /**
   * Log ERROR
   */
  static async logError(req, error, context = {}) {
    return this.log(req, 'ERROR', error.message || 'System error', {
      type: 'system',
      status: 'error',
      metadata: {
        stack: error.stack,
        context
      }
    });
  }

  /**
   * Log custom business operation
   */
  static async logBusiness(req, action, resourceType, resourceId, description, details = {}) {
    return this.log(req, action, description, {
      type: resourceType,
      resourceId: String(resourceId),
      resourceType,
      metadata: details
    });
  }

  /**
   * Log data import/export operation
   */
  static async logDataOperation(req, operation, entityType, count, details = {}) {
    const action = operation.toUpperCase();
    const description = `${operation} ${count} ${entityType} records`;
    
    return this.log(req, action, description, {
      type: 'data',
      resourceType: entityType,
      metadata: {
        operation,
        count,
        ...details
      }
    });
  }

  /**
   * Log configuration change
   */
  static async logConfigChange(req, configType, changes, description) {
    return this.log(req, 'CONFIG_UPDATE', description || `Updated ${configType} configuration`, {
      type: 'configuration',
      resourceType: configType,
      metadata: { changes }
    });
  }
}

module.exports = AuditLogger;
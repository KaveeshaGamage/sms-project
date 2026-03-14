// backend/shared/utils/auditLogger.js
const axios = require('axios');

// Use the gateway URL for internal communication
const GATEWAY_URL = 'http://api-gateway:5000';
const AUDIT_API = `${GATEWAY_URL}/api/history/activities`;

const auditLogger = {
  /**
   * Log an action to the audit system via API call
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
          path: req.path
        }
      };

      // Send to audit service via API (don't await - fire and forget)
      axios.post(AUDIT_API, logData, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }).catch(err => console.error('Audit log failed:', err.message));

      console.log(`✅ Audit log created: ${action} - ${description}`);
      return true;
    } catch (error) {
      console.error('❌ Failed to create audit log:', error.message);
      return false;
    }
  },

  logLogin: async (req, user, success = true) => {
    return auditLogger.log(
      req,
      'LOGIN',
      success ? `User ${user?.email || req.body?.email} logged in` : `Failed login attempt for ${req.body?.email}`,
      {
        type: 'auth',
        status: success ? 'success' : 'error',
        resourceId: user?.id,
        resourceType: 'user'
      }
    );
  },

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
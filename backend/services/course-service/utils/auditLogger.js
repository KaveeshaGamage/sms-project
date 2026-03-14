const ActivityLog = require('../models/ActivityLog');

const logActivity = async (userId, actionType, description, link = null) => {
  try {
    const logData = {
      user_id: userId,
      action_type: actionType,
      description: description,
      link: link
    };
    
    const logId = await ActivityLog.create(logData);
    console.log();
    return logId;
  } catch (error) {
    console.error('[AUDIT] Failed to log activity:', error.message);
    return null;
  }
};

module.exports = { logActivity };

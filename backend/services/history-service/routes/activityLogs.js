// backend/services/history-service/routes/activityLogs.js
const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const ActivityLog = require('../models/ActivityLog');

// POST create new activity log (PUBLIC - no auth required for login logs)
router.post('/', async (req, res) => {
  try {
    console.log('📝 Creating activity log:', req.body);
    
    // Check if user is authenticated (for regular logs) or use provided user data (for login logs)
    let userId = req.user?.id;
    let userEmail = req.user?.email;

    // If no authenticated user, try to get from request body (for login logs)
    if (!userId && req.body.userId) {
      userId = req.body.userId;
      userEmail = req.body.user;
      console.log('📝 Using provided user data for login log:', { userId, userEmail });
    }

    const {
      action,
      description,
      type = 'system',
      status = 'success',
      resourceId,
      resourceType,
      metadata = {}
    } = req.body;

    // Validate required fields
    if (!action) {
      return res.status(400).json({
        success: false,
        message: 'Action is required'
      });
    }
    
    if (!description) {
      return res.status(400).json({
        success: false,
        message: 'Description is required'
      });
    }

    const logData = {
      userId: userId || null,
      user: userEmail || req.body.user || 'system',
      action,
      description,
      type,
      status,
      ipAddress: req.ip || req.connection.remoteAddress,
      userAgent: req.headers['user-agent'],
      resourceId,
      resourceType,
      metadata
    };

    const result = await ActivityLog.create(logData);
    
    console.log('✅ Activity log created with ID:', result);
    
    res.json({
      success: true,
      message: 'Activity log created',
      logId: result
    });
  } catch (error) {
    console.error('❌ Error creating activity log:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
});

// GET all activities with filters and pagination (PROTECTED)
router.get('/', authenticateToken, async (req, res) => {
  try {
    console.log('📋 Getting activities for user:', req.user?.email);
    
    const filters = {
      page: parseInt(req.query.page) || 1,
      limit: parseInt(req.query.limit) || 100,
      sortBy: req.query.sortBy || 'timestamp',
      sortOrder: req.query.sortOrder || 'DESC',
      userId: req.query.userId,
      action: req.query.action,
      type: req.query.type,
      status: req.query.status,
      startDate: req.query.startDate,
      endDate: req.query.endDate,
      search: req.query.search
    };
    
    if (filters.page < 1) filters.page = 1;
    if (filters.limit < 1) filters.limit = 100;
    if (filters.limit > 1000) filters.limit = 1000;
    
    console.log('📊 Applied filters:', filters);
    
    const result = await ActivityLog.findAll(filters);
    
    res.json({
      success: true,
      activities: result.activities,
      pagination: result.pagination
    });
  } catch (error) {
    console.error('❌ Error fetching activities:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
});

// GET single activity by ID (PROTECTED)
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const activity = await ActivityLog.findById(req.params.id);
    
    if (!activity) {
      return res.status(404).json({
        success: false,
        message: 'Activity not found'
      });
    }
    
    res.json({
      success: true,
      activity
    });
  } catch (error) {
    console.error('❌ Error fetching activity:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
});

// GET statistics overview (PROTECTED)
router.get('/statistics/overview', authenticateToken, async (req, res) => {
  try {
    console.log('📊 Getting activity statistics');
    
    const statistics = await ActivityLog.getStatistics();
    
    res.json({
      success: true,
      statistics
    });
  } catch (error) {
    console.error('❌ Error fetching statistics:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
});

// GET activities for a specific user (PROTECTED)
router.get('/user/:userId', authenticateToken, async (req, res) => {
  try {
    console.log(`📋 Getting activities for user ID: ${req.params.userId}`);
    
    const limit = parseInt(req.query.limit) || 50;
    const activities = await ActivityLog.getUserActivity(req.params.userId, limit);
    
    res.json({
      success: true,
      activities,
      count: activities.length
    });
  } catch (error) {
    console.error('❌ Error fetching user activities:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
});

// GET recent activities (PROTECTED)
router.get('/recent/list', authenticateToken, async (req, res) => {
  try {
    console.log('📋 Getting recent activities');
    
    const limit = parseInt(req.query.limit) || 50;
    const activities = await ActivityLog.getRecent(limit);
    
    res.json({
      success: true,
      activities,
      count: activities.length
    });
  } catch (error) {
    console.error('❌ Error fetching recent activities:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
});

// GET activities by action (PROTECTED)
router.get('/action/:action', authenticateToken, async (req, res) => {
  try {
    console.log(`📋 Getting activities for action: ${req.params.action}`);
    
    const limit = parseInt(req.query.limit) || 100;
    const activities = await ActivityLog.getByAction(req.params.action, limit);
    
    res.json({
      success: true,
      activities,
      count: activities.length
    });
  } catch (error) {
    console.error('❌ Error fetching activities by action:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
});

// TEST ENDPOINT - Create a test log (PUBLIC for testing)
router.post('/test/create', async (req, res) => {
  try {
    console.log('🧪 Creating test activity log');
    
    const testLog = {
      userId: req.body.userId || null,
      user: req.body.user || 'test@example.com',
      action: 'TEST',
      description: 'Test audit log entry',
      type: 'system',
      status: 'success',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    };

    const result = await ActivityLog.create(testLog);
    
    res.json({
      success: true,
      message: 'Test log created',
      logId: result
    });
  } catch (error) {
    console.error('❌ Error creating test log:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
});

module.exports = router;
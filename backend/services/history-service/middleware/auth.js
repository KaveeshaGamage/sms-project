// backend/services/history-service/middleware/auth.js
const jwt = require('jsonwebtoken');

// IMPORTANT: This MUST match the secret in auth service
const JWT_SECRET = process.env.JWT_SECRET || '4b1e2e9b43b00961d5c0368f3423d38e880b621c76c61a2b06f10c4398be09389512c33f793fda6f074b198675565c065722ec18fabbe5fbe9d0ea89cc07fa6b';

// Modified middleware to allow public POST to /activities for login logs
const authenticateToken = (req, res, next) => {
  // Allow public POST to /api/history/activities (for login logs)
  if (req.method === 'POST' && req.path === '/activities') {
    console.log('📝 Public POST to /activities allowed (for login logs)');
    // Still try to extract user info if token exists, but don't require it
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (token) {
      try {
        const decoded = jwt.verify(token, JWT_SECRET);
        console.log('✅ Token found for public POST, user:', decoded.email);
        req.user = decoded;
      } catch (error) {
        console.log('⚠️ Invalid token provided, but allowing public POST');
        // Continue without user
      }
    }
    return next();
  }

  // For all other routes, require authentication
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  console.log('Auth header:', authHeader ? 'Present' : 'Missing');
  console.log('Token:', token ? `${token.substring(0, 20)}...` : 'None');

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Access token required'
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    console.log('✅ Token verified for user:', decoded.email);
    req.user = decoded;
    next();
  } catch (error) {
    console.error('❌ Token verification failed:', error.message);
    return res.status(403).json({
      success: false,
      message: 'Invalid or expired token'
    });
  }
};

module.exports = {
  authenticateToken
};
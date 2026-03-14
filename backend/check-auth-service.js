const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { createProxyMiddleware } = require('http-proxy-middleware');
const rateLimit = require('express-rate-limit');
const jwt = require('jsonwebtoken');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Updated CORS configuration
const allowedOrigins = [
  'http://localhost:3000',
  'http://localhost:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:3000'
];

app.use(cors({
  origin: function(origin, callback) {
    if (!origin) return callback(null, true);
    if (allowedOrigins.indexOf(origin) === -1) {
      const msg = 'The CORS policy does not allow access from this origin.';
      return callback(new Error(msg), false);
    }
    return callback(null, true);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept']
}));

// Handle preflight requests
app.options('*', cors());

app.use(express.json());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100
});
app.use('/api', limiter);

// Service URLs
const SERVICES = {
  auth: 'http://localhost:5001',
  students: 'http://localhost:5002',
  courses: 'http://localhost:5003',
  history: 'http://localhost:5004'
};

// Special handling for auth login (no token required)
app.post('/api/auth/login', async (req, res) => {
  console.log('=== GATEWAY: Login Request ===');
  console.log('Body:', { ...req.body, password: req.body.password ? '***' : undefined });
  
  try {
    // Forward the request to auth service
    const axios = require('axios');
    const response = await axios.post(`${SERVICES.auth}/login`, req.body, {
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    console.log('✅ Auth service response:', response.status);
    res.status(response.status).json(response.data);
  } catch (error) {
    console.log('❌ Auth service error:');
    if (error.response) {
      console.log('  Status:', error.response.status);
      console.log('  Data:', error.response.data);
      res.status(error.response.status).json(error.response.data);
    } else {
      console.log('  Message:', error.message);
      res.status(500).json({ 
        success: false, 
        message: 'Auth service unavailable' 
      });
    }
  }
});

// Token validation middleware (for other routes)
const validateToken = (req, res, next) => {
  // Skip for auth routes
  if (req.path === '/api/auth/login' || req.path.startsWith('/api/auth/')) {
    return next();
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ 
      success: false, 
      message: 'No token provided' 
    });
  }

  const token = authHeader.split(' ')[1];
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || '4b1e2e9b43b00961d5c0368f3423d38e880b621c76c61a2b06f10c4398be09389512c33f793fda6f074b198675565c065722ec18fabbe5fbe9d0ea89cc07fa6b');
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ 
      success: false, 
      message: 'Invalid or expired token' 
    });
  }
};

// Apply token validation
app.use('/api', validateToken);

// Proxy middleware for other routes
const createServiceProxy = (target) => {
  return createProxyMiddleware({
    target,
    changeOrigin: true,
    pathRewrite: (path, req) => {
      return path.replace(/^\/api/, '');
    },
    onProxyReq: (proxyReq, req, res) => {
      if (req.user) {
        proxyReq.setHeader('X-User-Id', req.user.id);
        proxyReq.setHeader('X-User-Role', req.user.role);
      }
    },
    onError: (err, req, res) => {
      console.error(`Proxy Error:`, err.message);
      res.status(503).json({ 
        success: false, 
        message: 'Service unavailable'
      });
    }
  });
};

// Route to other services (excluding auth which we handled above)
app.use('/api/students', createServiceProxy(SERVICES.students));
app.use('/api/courses', createServiceProxy(SERVICES.courses));
app.use('/api/course-history', createServiceProxy(SERVICES.history));

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    gateway: 'running',
    timestamp: new Date(),
    services: SERVICES
  });
});

app.listen(PORT, () => {
  console.log(`✅ API Gateway running on port ${PORT}`);
  console.log('Allowed CORS origins:', allowedOrigins);
});
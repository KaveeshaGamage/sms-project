// backend/services/auth-service/index.js
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const { authenticateToken, isAdmin } = require('./middleware/auth'); // Add this

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;

// CORS configuration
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
      const msg = 'The CORS policy for this site does not allow access from the specified Origin.';
      return callback(new Error(msg), false);
    }
    return callback(null, true);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept']
}));

app.options('*', cors());
app.use(express.json());

// Request logging middleware
app.use((req, res, next) => {
  console.log(`\n[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// Routes - Mount with /api prefix to match gateway
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);  // This is correct - mounts at /api/admin

// Also keep root routes for backward compatibility
app.use('/auth', authRoutes);
app.use('/api/admin', adminRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    service: 'auth-service',
    database: 'auth_db',
    timestamp: new Date()
  });
});

// Debug endpoints
app.get('/api/debug/token', authenticateToken, (req, res) => {
  res.json({ success: true, user: req.user });
});

app.get('/api/debug/admin', authenticateToken, isAdmin, (req, res) => {
  res.json({ success: true, user: req.user });
});

// 404 handler
app.use((req, res) => {
  console.log(`❌ 404 - Not Found: ${req.method} ${req.path}`);
  res.status(404).json({ 
    success: false, 
    message: `Cannot ${req.method} ${req.path}` 
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('❌ Auth Service Error:', err);
  res.status(500).json({ 
    success: false, 
    message: 'Internal server error' 
  });
});

app.listen(PORT, () => {
  console.log('\n✅✅✅ AUTH SERVICE STARTED SUCCESSFULLY ✅✅✅');
  console.log('=' .repeat(60));
  console.log(`📡 PORT: ${PORT}`);
  console.log(`🗄️  DATABASE: auth_db`);
  console.log('=' .repeat(60));
  
  console.log('\n📌 AVAILABLE ENDPOINTS:');
  console.log('\n   🔓 Public Auth Routes:');
  console.log(`   POST /api/auth/login        - User login`);
  console.log(`   POST /api/auth/verify       - Verify token`);
  console.log(`   POST /api/auth/logout       - User logout`);
  
  console.log('\n   🔒 Protected Admin Routes:');
  console.log(`   GET    /api/admin/users        - Get all users`);
  console.log(`   GET    /api/admin/users/:id    - Get user by ID`);
  console.log(`   POST   /api/admin/register     - Register new admin`);
  console.log(`   PUT    /api/admin/users/:id    - Update user`);
  console.log(`   DELETE /api/admin/users/:id    - Delete user`);
  
  console.log('\n   🔧 Debug Routes:');
  console.log(`   GET    /api/debug/token        - Test token`);
  console.log(`   GET    /api/debug/admin        - Test admin`);
  
  console.log('\n   ℹ️  Other Routes:');
  console.log(`   GET    /health                 - Health check`);
  
  console.log('\n✅ Auth Service is ready to handle requests!\n');
});
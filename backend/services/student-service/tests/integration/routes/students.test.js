const request = require('supertest');
const app = require('../../../server');
const pool = require('../../../db.config');
const jwt = require('jsonwebtoken');

jest.mock('../../../db.config');
jest.mock('jsonwebtoken');

describe('Student Routes', () => {
  let adminToken, userToken;

  beforeEach(() => {
    jest.clearAllMocks();
    adminToken = 'admin-token';
    userToken = 'user-token';
    
    jwt.verify.mockImplementation((token, secret, callback) => {
      if (token === 'admin-token') {
        callback(null, { id: 1, role: 'admin', email: 'admin@test.com' });
      } else {
        callback(null, { id: 2, role: 'user', email: 'user@test.com' });
      }
    });
  });

  describe('GET /api/students', () => {
    it('should return all students for admin', async () => {
      pool.execute.mockResolvedValue([[{ id: 1, name: 'John' }]]);

      const response = await request(app)
        .get('/api/students')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
    });

    it('should return 403 for non-admin', async () => {
      const response = await request(app)
        .get('/api/students')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(403);
    });
  });

  describe('POST /api/students', () => {
    it('should create student for admin', async () => {
      pool.execute.mockResolvedValue([{ insertId: 5 }]);

      const response = await request(app)
        .post('/api/students')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          student_id: 'ST005',
          name: 'New Student',
          email: 'new@test.com'
        });

      expect(response.status).toBe(201);
    });
  });
});
const request = require('supertest');
const app = require('../../../server');
const pool = require('../../../db.config');
const bcrypt = require('bcryptjs');

jest.mock('../../../db.config');
jest.mock('bcryptjs');

describe('Auth Routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/auth/login', () => {
    it('should return 400 if email missing', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({ password: 'password123' });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('should return 401 if user not found', async () => {
      pool.execute.mockResolvedValue([[]]);

      const response = await request(app)
        .post('/api/auth/login')
        .send({ email: 'nonexistent@test.com', password: 'password123' });

      expect(response.status).toBe(401);
    });

    it('should return 401 if password invalid', async () => {
      const mockUser = { id: 1, email: 'test@test.com', password: 'hashed' };
      pool.execute.mockResolvedValue([[mockUser]]);
      bcrypt.compare.mockResolvedValue(false);

      const response = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@test.com', password: 'wrong' });

      expect(response.status).toBe(401);
    });

    it('should return 200 and token if login successful', async () => {
      const mockUser = { id: 1, email: 'test@test.com', password: 'hashed', name: 'Test', role: 'user' };
      pool.execute.mockResolvedValue([[mockUser]]);
      bcrypt.compare.mockResolvedValue(true);

      const response = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@test.com', password: 'correct' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.token).toBeDefined();
    });
  });

  describe('POST /api/auth/verify', () => {
    it('should return 401 if no token', async () => {
      const response = await request(app)
        .post('/api/auth/verify');

      expect(response.status).toBe(401);
    });

    it('should return user data if token valid', async () => {
      const response = await request(app)
        .post('/api/auth/verify')
        .set('Authorization', 'Bearer valid-token');

      expect(response.status).toBe(200);
    });
  });
});
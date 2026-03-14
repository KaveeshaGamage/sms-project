const request = require('supertest');
const app = require('../../../server');
const pool = require('../../../db.config');
const jwt = require('jsonwebtoken');

jest.mock('../../../db.config');
jest.mock('jsonwebtoken');

describe('Admin Routes', () => {
  let adminToken;

  beforeEach(() => {
    jest.clearAllMocks();
    adminToken = 'admin-token';
    jwt.verify.mockImplementation((token, secret, callback) => {
      callback(null, { id: 1, role: 'admin', email: 'admin@test.com' });
    });
  });

  describe('GET /api/admin/users', () => {
    it('should return all users for admin', async () => {
      const mockUsers = [
        { id: 1, email: 'admin@test.com', name: 'Admin' },
        { id: 2, email: 'user@test.com', name: 'User' }
      ];
      pool.execute.mockResolvedValue([mockUsers]);

      const response = await request(app)
        .get('/api/admin/users')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.users).toHaveLength(2);
    });

    it('should return 401 without token', async () => {
      const response = await request(app)
        .get('/api/admin/users');

      expect(response.status).toBe(401);
    });
  });

  describe('GET /api/admin/users/:id', () => {
    it('should return user by id', async () => {
      const mockUser = { id: 1, email: 'test@test.com', name: 'Test' };
      pool.execute.mockResolvedValue([[mockUser]]);

      const response = await request(app)
        .get('/api/admin/users/1')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.user).toEqual(mockUser);
    });

    it('should return 404 if user not found', async () => {
      pool.execute.mockResolvedValue([[]]);

      const response = await request(app)
        .get('/api/admin/users/999')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(404);
    });
  });

  describe('POST /api/admin/register', () => {
    it('should create new admin user', async () => {
      pool.execute.mockResolvedValueOnce([[]]); // no existing user
      pool.execute.mockResolvedValueOnce([{ insertId: 5 }]); // insert

      const response = await request(app)
        .post('/api/admin/register')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'New Admin',
          email: 'newadmin@test.com',
          password: 'password123'
        });

      expect(response.status).toBe(200);
      expect(response.body.userId).toBe(5);
    });
  });

  describe('PUT /api/admin/users/:id', () => {
    it('should update user', async () => {
      pool.execute.mockResolvedValueOnce([[{ id: 1 }]]); // user exists
      pool.execute.mockResolvedValueOnce([{ affectedRows: 1 }]); // update

      const response = await request(app)
        .put('/api/admin/users/2')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Updated Name' });

      expect(response.status).toBe(200);
    });
  });

  describe('DELETE /api/admin/users/:id', () => {
    it('should delete user', async () => {
      pool.execute.mockResolvedValueOnce([[{ id: 2, name: 'Test' }]]); // user exists
      pool.execute.mockResolvedValueOnce([{ affectedRows: 1 }]); // delete

      const response = await request(app)
        .delete('/api/admin/users/2')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
    });
  });
});
const User = require('../../../models/User');
const pool = require('../../../db.config');
const bcrypt = require('bcryptjs');

jest.mock('../../../db.config', () => ({
  execute: jest.fn()
}));

jest.mock('bcryptjs');

describe('User Model', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('findByEmail', () => {
    it('should return user when email exists', async () => {
      const mockUser = { id: 1, email: 'test@test.com', name: 'Test User' };
      pool.execute.mockResolvedValue([[mockUser]]);

      const result = await User.findByEmail('test@test.com');

      expect(result).toEqual(mockUser);
      expect(pool.execute).toHaveBeenCalledWith(
        'SELECT * FROM users WHERE email = ?',
        ['test@test.com']
      );
    });

    it('should return undefined when email does not exist', async () => {
      pool.execute.mockResolvedValue([[]]);

      const result = await User.findByEmail('nonexistent@test.com');

      expect(result).toBeUndefined();
    });
  });

  describe('findById', () => {
    it('should return user when id exists', async () => {
      const mockUser = { id: 1, email: 'test@test.com', name: 'Test User' };
      pool.execute.mockResolvedValue([[mockUser]]);

      const result = await User.findById(1);

      expect(result).toEqual(mockUser);
      expect(pool.execute).toHaveBeenCalledWith(
        'SELECT id, email, name, role, created_at FROM users WHERE id = ?',
        [1]
      );
    });
  });

  describe('create', () => {
    it('should create a new user and return insertId', async () => {
      const userData = {
        email: 'new@test.com',
        password: 'password123',
        name: 'New User',
        role: 'admin'
      };

      bcrypt.hash.mockResolvedValue('hashedPassword');
      pool.execute.mockResolvedValue([{ insertId: 5 }]);

      const result = await User.create(userData);

      expect(result).toBe(5);
      expect(bcrypt.hash).toHaveBeenCalledWith('password123', 10);
    });
  });

  describe('update', () => {
    it('should update user and return true', async () => {
      pool.execute.mockResolvedValue([{ affectedRows: 1 }]);

      const result = await User.update(1, { name: 'Updated Name' });

      expect(result).toBe(true);
    });
  });

  describe('delete', () => {
    it('should delete user and return true', async () => {
      pool.execute.mockResolvedValue([{ affectedRows: 1 }]);

      const result = await User.delete(1);

      expect(result).toBe(true);
    });
  });

  describe('getAll', () => {
    it('should return all users', async () => {
      const mockUsers = [
        { id: 1, email: 'user1@test.com' },
        { id: 2, email: 'user2@test.com' }
      ];
      pool.execute.mockResolvedValue([mockUsers]);

      const result = await User.getAll();

      expect(result).toEqual(mockUsers);
    });
  });

  describe('logActivity', () => {
    it('should log activity and return insertId', async () => {
      pool.execute.mockResolvedValue([{ insertId: 10 }]);

      const result = await User.logActivity(1, 'TEST_ACTION', 'Test description');

      expect(result).toBe(10);
    });
  });

  describe('getRecentActivities', () => {
    it('should return recent activities', async () => {
      const mockActivities = [{ id: 1, action_type: 'TEST' }];
      pool.query.mockResolvedValue([mockActivities]);

      const result = await User.getRecentActivities(5);

      expect(result).toEqual(mockActivities);
    });
  });
});
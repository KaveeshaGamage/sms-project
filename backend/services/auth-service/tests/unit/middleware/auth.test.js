const { authenticateToken, isAdmin, authorize } = require('../../../middleware/auth');
const jwt = require('jsonwebtoken');

jest.mock('jsonwebtoken');

describe('Auth Middleware', () => {
  let req, res, next;

  beforeEach(() => {
    req = {
      headers: {}
    };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };
    next = jest.fn();
  });

  describe('authenticateToken', () => {
    it('should return 401 if no token', async () => {
      await authenticateToken(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: 'Access token required'
      });
    });

    it('should call next if token valid', async () => {
      req.headers.authorization = 'Bearer valid-token';
      const mockUser = { id: 1, email: 'test@test.com' };
      
      jwt.verify.mockImplementation((token, secret, callback) => {
        callback(null, mockUser);
      });

      await authenticateToken(req, res, next);

      expect(req.user).toEqual(mockUser);
      expect(next).toHaveBeenCalled();
    });

    it('should return 403 if token invalid', async () => {
      req.headers.authorization = 'Bearer invalid-token';
      
      jwt.verify.mockImplementation((token, secret, callback) => {
        callback(new Error('Invalid token'), null);
      });

      await authenticateToken(req, res, next);

      expect(res.status).toHaveBeenCalledWith(403);
    });
  });

  describe('isAdmin', () => {
    it('should return 403 if user not admin', () => {
      req.user = { role: 'user' };

      isAdmin(req, res, next);

      expect(res.status).toHaveBeenCalledWith(403);
    });

    it('should call next if user is admin', () => {
      req.user = { role: 'admin' };

      isAdmin(req, res, next);

      expect(next).toHaveBeenCalled();
    });
  });

  describe('authorize', () => {
    it('should allow user with correct role', () => {
      req.user = { role: 'admin' };
      const middleware = authorize('admin', 'lecturer');

      middleware(req, res, next);

      expect(next).toHaveBeenCalled();
    });

    it('should deny user with wrong role', () => {
      req.user = { role: 'user' };
      const middleware = authorize('admin', 'lecturer');

      middleware(req, res, next);

      expect(res.status).toHaveBeenCalledWith(403);
    });
  });
});
import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import '../styles/resetPassword.css';

const API_URL = 'http://localhost:5000/api';

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [validToken, setValidToken] = useState(true);

  useEffect(() => {
    // Check if token exists
    if (!token) {
      setValidToken(false);
      setError('No reset token provided. Please request a new password reset link.');
    }
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validate passwords
    if (password.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);

    try {
      const response = await axios.post(`${API_URL}/auth/reset-password`, {
        token,
        newPassword: password
      });

      if (response.data.success) {
        setSuccess(true);
        // Redirect to login after 3 seconds
        setTimeout(() => {
          navigate('/login');
        }, 3000);
      }
    } catch (error) {
      console.error('Reset password error:', error);
      setError(error.response?.data?.message || 'Failed to reset password. The link may have expired.');
    } finally {
      setLoading(false);
    }
  };

  if (!validToken) {
    return (
      <div className="rp-container">
        <div className="rp-wrapper">
          <div className="rp-form-side">
            <div className="rp-header">
              <div className="rp-logo-box">
                <span className="rp-logo-text">KDU</span>
              </div>
              <h1 className="rp-title">Invalid Reset Link</h1>
            </div>

            <div className="rp-error-container">
              <div className="rp-error-icon">!</div>
              <h3>Invalid or Expired Link</h3>
              <p>{error}</p>
              <Link to="/forgot-password" className="rp-back-link">
                Request New Reset Link
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="rp-container">
        <div className="rp-wrapper">
          <div className="rp-form-side">
            <div className="rp-header">
              <div className="rp-logo-box">
                <span className="rp-logo-text">KDU</span>
              </div>
              <h1 className="rp-title">Password Reset</h1>
            </div>

            <div className="rp-success-message">
              <div className="rp-success-icon">✓</div>
              <h3>Password Changed Successfully!</h3>
              <p>Your password has been reset. You can now login with your new password.</p>
              <p className="rp-redirect-note">Redirecting to login in 3 seconds...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rp-container">
      <div className="rp-wrapper">
        <div className="rp-form-side">
          <div className="rp-header">
            <div className="rp-logo-box">
              <span className="rp-logo-text">KDU</span>
            </div>
            <h1 className="rp-title">Reset Password</h1>
          </div>

          <h2 className="rp-subtitle">Create New Password</h2>
          <p className="rp-description">
            Enter your new password below.
          </p>

          {error && (
            <div className="rp-error-message">
              <p>{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="rp-form">
            <div className="rp-input-group">
              <label className="rp-label">New Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="rp-input"
                placeholder="Enter new password"
                required
                disabled={loading}
                minLength={6}
              />
            </div>

            <div className="rp-input-group">
              <label className="rp-label">Confirm Password</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="rp-input"
                placeholder="Confirm new password"
                required
                disabled={loading}
                minLength={6}
              />
            </div>

            <button 
              type="submit" 
              className="rp-reset-btn"
              disabled={loading}
            >
              {loading ? 'Resetting...' : 'Reset Password'}
            </button>
          </form>

          <div className="rp-back-to-login">
            <Link to="/login" className="rp-login-link">
              Back to Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;
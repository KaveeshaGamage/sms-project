import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import '../styles/forgetPassword.css';

const API_URL = 'http://localhost:5000/api';

const ForgotPassword = ({ onBackToLogin }) => {
  const [email, setEmail] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      console.log('Sending forgot password request for:', email);
      
      const response = await axios.post(`${API_URL}/auth/forgot-password`, { 
        email 
      });
      
      console.log('Forgot password response:', response.data);
      
      if (response.data.success) {
        setIsSubmitted(true);
        // Auto hide success message after 5 seconds
        setTimeout(() => {
          setIsSubmitted(false);
          // Optionally redirect to login
          navigate('/login');
        }, 5000);
      }
    } catch (error) {
      console.error('Forgot password error:', error);
      console.error('Error response:', error.response?.data);
      
      if (error.response?.status === 401) {
        setError('This feature requires authentication. Please login first.');
      } else if (error.response?.status === 404) {
        setError('Password reset endpoint not found. Please contact support.');
      } else {
        setError(error.response?.data?.message || 'Failed to send reset link. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const renderBackButton = () => {
    if (onBackToLogin) {
      return (
        <button onClick={onBackToLogin} className="fp-login-link">
          Back to Login
        </button>
      );
    }
    
    return (
      <Link to="/login" className="fp-login-link">
        Back to Login
      </Link>
    );
  };

  return (
    <div className="fp-container">
      <div className="fp-wrapper">
        <div className="fp-form-side">
          <div className="fp-header">
            <div className="fp-logo-box">
              <span className="fp-logo-text">KDU</span>
            </div>
            <h1 className="fp-title">Forgot Password?</h1>
          </div>

          <h2 className="fp-subtitle">Reset Your Password</h2>
          <p className="fp-description">
            Enter your email address and we'll send you a link to reset your password.
          </p>

          {error && (
            <div className="fp-error-message">
              <p>{error}</p>
            </div>
          )}

          {isSubmitted ? (
            <div className="fp-success-message show">
              <div className="fp-success-icon">✓</div>
              <h3>Reset Link Sent!</h3>
              <p>Check your email for password reset instructions. The link will expire in 1 hour.</p>
              <p className="fp-redirect-note">Redirecting to login in 5 seconds...</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="fp-form">
              <div className="fp-input-group">
                <label className="fp-label">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="fp-input"
                  placeholder="Enter your registered email"
                  required
                  disabled={loading}
                />
              </div>

              <button 
                type="submit" 
                className="fp-reset-btn"
                disabled={loading}
              >
                {loading ? 'Sending...' : 'Send Reset Link'}
              </button>
            </form>
          )}

          <div className="fp-back-to-login">
            <span>Remember your password?</span>
            {renderBackButton()}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
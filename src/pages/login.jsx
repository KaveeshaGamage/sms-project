import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios'; // Make sure to install axios: npm install axios
import '../styles/login.css';

const Login = ({ onSwitch }) => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error when user starts typing
    setError('');
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Make sure this URL matches your backend
      const response = await axios.post('http://localhost:5000/api/auth/login', {
        email: formData.email,
        password: formData.password,
        rememberMe
      });

      console.log('Login response:', response.data); // Add this to debug

      if (response.data.success) {
        // Store token in localStorage or sessionStorage based on rememberMe
        if (rememberMe) {
          localStorage.setItem('token', response.data.token);
          localStorage.setItem('user', JSON.stringify(response.data.user));
        } else {
          sessionStorage.setItem('token', response.data.token);
          sessionStorage.setItem('user', JSON.stringify(response.data.user));
        }
        
        // Set default Authorization header for all future requests
        axios.defaults.headers.common['Authorization'] = `Bearer ${response.data.token}`;
        
        // Redirect to dashboard
        navigate('/dashboard');
      }
    } catch (error) {
      console.error('Login error:', error);
      console.error('Error response:', error.response); // Add this to debug
      setError(
        error.response?.data?.message || 
        'Login failed. Please check your credentials and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-wrapper">
        {/* Left Side - Login Form */}
        <div className="login-form-side">
          <div className="logo-header">
            <div className="logo-box">
              <span className="logo-text">KDU</span>
            </div>
            <h1 className="login-title">Administrator Login</h1>
          </div>

          <h2 className="welcome-text">Welcome Back Admin!</h2>
          <p className="subtitle">
            Sign in to your administrator account to manage student registrations, courses, and more.
          </p>

          {error && (
            <div className="error-message">
              {error}
            </div>
          )}

          <form onSubmit={handleLoginSubmit} className="login-form">
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className="form-input"
                placeholder="Enter your email"
                required
                disabled={loading}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                className="form-input"
                placeholder="Enter your password"
                required
                disabled={loading}
              />
            </div>

            <div className="form-options">
              <label className="remember-me">
                <input 
                  type="checkbox" 
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  disabled={loading}
                /> 
                Remember me
              </label>
              <a href="/forgot-password" className="forgot-password">Forgot Password?</a>
            </div>

            <button 
              type="submit" 
              className="submit-btn"
              disabled={loading}
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        </div>

        {/* Right Side - Background with Content */}
        <div className="login-hero-side">
          <div className="hero-overlay">
            <div className="hero-circle-logo">
              <div className="logo-circle">
                <img 
                  src="/src/assets/kdu-logo.png" 
                  alt="KDU Logo" 
                  className="logo-image"
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.parentElement.innerHTML = '<span class="logo-fallback">KDU</span>';
                  }}
                />
              </div>
            </div>
            <div className="hero-content">
              <h2 className="hero-title">Student Management System</h2>
              <div className="hero-description">
                <p>Streamline your academic operations with our comprehensive platform for student enrollment, course management, and analytics.</p>
                <ul className="features-list">
                  <li> Student Registration Management</li>
                  <li> Course Enrollment System</li>
                  <li> Academic Performance Tracking</li>
                  <li> Real-time Analytics Dashboard</li>
                </ul>
              </div>
              <div className="hero-footer">
                <p className="university-name">Kotelawala Defense University</p>
                <p className="department">Department of Computing</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
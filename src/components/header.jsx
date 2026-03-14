// src/components/Header.jsx
import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import '../styles/header.css';

const Header = () => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [user, setUser] = useState(null);
  const dropdownRef = useRef(null);
  const mobileMenuRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  // Get user data from localStorage on component mount
  useEffect(() => {
    const userStr = localStorage.getItem('user') || sessionStorage.getItem('user');
    if (userStr) {
      try {
        const userData = JSON.parse(userStr);
        setUser(userData);
      } catch (error) {
        console.error('Error parsing user data:', error);
      }
    }
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(event.target)) {
        setMobileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const toggleDropdown = () => {
    setDropdownOpen(!dropdownOpen);
  };

  const toggleMobileMenu = () => {
    setMobileMenuOpen(!mobileMenuOpen);
  };

  const handleLogout = () => {
    // Clear all storage
    localStorage.clear();
    sessionStorage.clear();
    
    // Redirect to login
    navigate('/login');
  };

  const getInitials = () => {
    if (!user || !user.name) return 'U';
    
    const nameParts = user.name.split(' ');
    if (nameParts.length >= 2) {
      return (nameParts[0][0] + nameParts[1][0]).toUpperCase();
    }
    return nameParts[0][0].toUpperCase();
  };

  const getUserDisplayName = () => {
    if (!user || !user.name) return 'User';
    
    const nameParts = user.name.split(' ');
    if (nameParts.length >= 2) {
      return `${nameParts[0]} ${nameParts[1]}`;
    }
    return user.name;
  };

  const getUserEmail = () => {
    return user?.email || 'user@example.com';
  };

  const getUserRole = () => {
    if (!user || !user.role) return 'User';
    
    return user.role
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const handleNavigation = (path) => {
    navigate(path);
    setDropdownOpen(false);
    setMobileMenuOpen(false);
  };

  const isActive = (path) => {
    return location.pathname === path ? 'hd-active' : '';
  };

  return (
    <header className="hd-header">
      <div className="hd-container">
        {/* Logo Section */}
        <div className="hd-logo">
          <img 
            src="/src/assets/kdu-logo.png" 
            alt="KDU Logo" 
            className="hd-logo-image"
            onError={(e) => {
              e.target.style.display = 'none';
              e.target.nextSibling.style.display = 'block';
            }}
          />
          <h1 className="hd-logo-text">Student Management System</h1>
        </div>

        {/* Desktop Navigation Menu */}
        <nav className="hd-nav">
          <ul className="hd-nav-list">
            <li className="hd-nav-item">
              <a href="/dashboard" className={`hd-nav-link ${isActive('/dashboard')}`}>
                <span>Dashboard</span>
              </a>
            </li>
            <li className="hd-nav-item">
              <a href="/courses" className={`hd-nav-link ${isActive('/courses')}`}>
                <span>Courses</span>
              </a>
            </li>
            <li className="hd-nav-item">
              <a href="/students" className={`hd-nav-link ${isActive('/students')}`}>
                <span>Students</span>
              </a>
            </li>
            <li className="hd-nav-item">
              <a href="/audit-logs" className={`hd-nav-link ${isActive('/audit-logs')}`}>
                <span>Audit Logs</span>
              </a>
            </li>
          </ul>
        </nav>

        {/* Mobile Menu Button */}
        <button className="hd-mobile-menu-btn" onClick={toggleMobileMenu}>
          ☰
        </button>

        {/* Mobile Navigation Menu */}
        {mobileMenuOpen && (
          <div className="hd-mobile-nav hd-nav-open" ref={mobileMenuRef}>
            <ul className="hd-mobile-nav-list">
              <li className="hd-mobile-nav-item">
                <a href="/dashboard" className={`hd-mobile-nav-link ${isActive('/dashboard')}`}>
                  <span>📊</span>
                  Dashboard
                </a>
              </li>
              <li className="hd-mobile-nav-item">
                <a href="/courses" className={`hd-mobile-nav-link ${isActive('/courses')}`}>
                  <span>📚</span>
                  Courses
                </a>
              </li>
              <li className="hd-mobile-nav-item">
                <a href="/students" className={`hd-mobile-nav-link ${isActive('/students')}`}>
                  <span>👥</span>
                  Students
                </a>
              </li>
              <li className="hd-mobile-nav-item">
                <a href="/audit-logs" className={`hd-mobile-nav-link ${isActive('/audit-logs')}`}>
                  <span>📋</span>
                  Audit Logs
                </a>
              </li>
            </ul>
          </div>
        )}

        {/* User Section with Dropdown */}
        <div className="hd-user" ref={dropdownRef}>
          <div className="hd-user-info">
            <span className="hd-user-name">{getUserDisplayName()}</span>
            <span className="hd-user-role">{getUserRole()}</span>
          </div>
          <div className="hd-user-avatar" onClick={toggleDropdown}>
            <div className="hd-avatar-placeholder">{getInitials()}</div>
            <i className={`hd-dropdown-arrow ${dropdownOpen ? 'hd-open' : ''}`}>▼</i>
          </div>

          {/* Dropdown Menu */}
          {dropdownOpen && (
            <div className="hd-dropdown-menu">
              <div className="hd-dropdown-header">
                <div className="hd-dropdown-avatar">{getInitials()}</div>
                <div className="hd-dropdown-user-info">
                  <h4>{getUserDisplayName()}</h4>
                  <p>{getUserEmail()}</p>
                  <span className="hd-user-badge">{getUserRole()}</span>
                </div>
              </div>
              
              <div className="hd-dropdown-divider"></div>
              
              <button 
                onClick={() => handleNavigation('/admin-profile')} 
                className="hd-dropdown-item"
              >
                <i className="hd-dropdown-icon">👤</i>
                <span>Admin Profile</span>
              </button>
              
              <button 
                onClick={() => handleNavigation('/help-support')} 
                className="hd-dropdown-item"
              >
                <i className="hd-dropdown-icon">❓</i>
                <span>Help & Support</span>
              </button>
              
              <div className="hd-dropdown-divider"></div>
              
              <button onClick={handleLogout} className="hd-dropdown-item hd-logout">
                <span className="hd-logout-text">Logout</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
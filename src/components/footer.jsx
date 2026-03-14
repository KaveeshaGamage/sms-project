// src/components/Footer.jsx
import React from 'react';
import '../styles/footer.css';

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="ft-footer">
      <div className="ft-container">
        {/* Main Footer Content */}
        <div className="ft-main-content">
          {/* Brand Section */}
          <div className="ft-brand-section">
            <div className="ft-brand-logo">
              <span className="ft-logo-text">KDU</span>
            </div>
            <p className="ft-brand-description">
              KDU University Portal - Empowering education through innovative technology and dedicated learning environment.
            </p>
            <div className="ft-social-links">
              <a href="https://facebook.com" className="ft-social-link" target="_blank" rel="noopener noreferrer">
                <i className="ft-social-icon">f</i>
              </a>
              <a href="https://twitter.com" className="ft-social-link" target="_blank" rel="noopener noreferrer">
                <i className="ft-social-icon">𝕏</i>
              </a>
              <a href="https://linkedin.com" className="ft-social-link" target="_blank" rel="noopener noreferrer">
                <i className="ft-social-icon">in</i>
              </a>
              <a href="https://instagram.com" className="ft-social-link" target="_blank" rel="noopener noreferrer">
                <i className="ft-social-icon">ig</i>
              </a>
              <a href="https://youtube.com" className="ft-social-link" target="_blank" rel="noopener noreferrer">
                <i className="ft-social-icon">▶️</i>
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div className="ft-links-section">
            <h3 className="ft-section-title">Quick Links</h3>
            <ul className="ft-links-list">
              <li><a href="/dashboard" className="ft-link">Dashboard</a></li>
              <li><a href="/courses" className="ft-link">Courses</a></li>
              <li><a href="/students" className="ft-link">Students</a></li>
               <li><a href="/audit-log" className="ft-link">Audit Log</a></li>
            </ul>
          </div>

          {/* Resources */}
          

          {/* University Info */}
          <div className="ft-info-section">
            <h3 className="ft-section-title">Contact Info</h3>
            <ul className="ft-info-list">
              <li className="ft-info-item">
                <i className="ft-info-icon">📍</i>
                <span>Kandawala Road, Rathmalana 10390, Sri Lanka</span>
              </li>
              <li className="ft-info-item">
                <i className="ft-info-icon">📞</i>
                <span>+0112 635 268</span>
              </li>
              <li className="ft-info-item">
                <i className="ft-info-icon">✉️</i>
                <span>kdudefence@kdu.ac.lk</span>
              </li>
              <li className="ft-info-item">
                <i className="ft-info-icon">🕒</i>
                <span>Mon - Fri: 8:00 AM - 6:00 PM</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Divider */}
        <div className="ft-divider"></div>

        {/* Bottom Section */}
        <div className="ft-bottom-section">
          <div className="ft-copyright">
            © {currentYear} KDU University Student Management System. All rights reserved.
          </div>
          
          <div className="ft-legal-links">
            <a href="/privacy" className="ft-legal-link">Privacy Policy</a>
            <a href="/terms" className="ft-legal-link">Terms of Service</a>
            <a href="/cookies" className="ft-legal-link">Cookie Policy</a>
            <a href="/accessibility" className="ft-legal-link">Accessibility</a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
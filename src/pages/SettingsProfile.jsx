// frontend/src/pages/Settings.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Header from '../components/header';
import Footer from '../components/footer';
import {
  FaCog, FaPalette, FaGlobe, FaBell, FaSave,
  FaArrowLeft, FaCheckCircle, FaExclamationCircle, FaSync
} from 'react-icons/fa';
import styles from '../styles/settings.module.css';

const API_URL = 'http://localhost:5000/api';

const Settings = () => {
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Settings state
  const [settings, setSettings] = useState({
    // General Settings
    siteName: 'Student Management System',
    itemsPerPage: 10,
    dateFormat: 'DD/MM/YYYY',
    timeFormat: '24h',
    
    // Theme Settings
    theme: 'light',
    primaryColor: '#3b82f6',
    
    // Notification Settings
    emailNotifications: true,
    systemNotifications: true,
    
    // System Settings
    maintenanceMode: false,
    debugMode: false,
    
    // Security Settings
    sessionTimeout: 30, // minutes
    maxLoginAttempts: 5,
    
    // Backup Settings
    autoBackup: false,
    backupFrequency: 'daily'
  });

  const getToken = () => localStorage.getItem('token') || sessionStorage.getItem('token');

  // Fetch settings on component mount
  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const token = getToken();
      const response = await axios.get(`${API_URL}/settings`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        setSettings(response.data.settings);
      } else {
        // If no settings in backend, try to load from localStorage
        const localSettings = localStorage.getItem('systemSettings');
        if (localSettings) {
          setSettings(JSON.parse(localSettings));
        }
        setMessage({ 
          type: 'info', 
          text: 'Loaded settings from local storage' 
        });
      }
    } catch (err) {
      console.error('Failed to fetch settings:', err);
      // Fallback to localStorage
      const localSettings = localStorage.getItem('systemSettings');
      if (localSettings) {
        setSettings(JSON.parse(localSettings));
        setMessage({ 
          type: 'info', 
          text: 'Using local settings. Backend connection failed.' 
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setSettings(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : 
              type === 'number' ? parseInt(value) : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage({ type: '', text: '' });

    try {
      const token = getToken();
      
      // Prepare payload with proper types
      const payload = {
        ...settings,
        itemsPerPage: parseInt(settings.itemsPerPage),
        sessionTimeout: parseInt(settings.sessionTimeout),
        maxLoginAttempts: parseInt(settings.maxLoginAttempts)
      };

      const response = await axios.post(`${API_URL}/settings`, payload, {
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.data.success) {
        // Also save to localStorage as backup
        localStorage.setItem('systemSettings', JSON.stringify(settings));
        
        setMessage({ 
          type: 'success', 
          text: 'Settings saved successfully!' 
        });

        // Apply theme changes immediately
        applyThemeChanges(settings);
        
        setTimeout(() => setMessage({ type: '', text: '' }), 3000);
      } else {
        throw new Error(response.data.message || 'Failed to save settings');
      }
    } catch (err) {
      console.error('Failed to save settings:', err);
      
      // Fallback: save to localStorage only
      localStorage.setItem('systemSettings', JSON.stringify(settings));
      
      setMessage({ 
        type: 'warning', 
        text: 'Settings saved locally. Backend connection failed.' 
      });
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (window.confirm('Reset all settings to default values?')) {
      try {
        const token = getToken();
        const response = await axios.post(`${API_URL}/settings/reset`, {}, {
          headers: { Authorization: `Bearer ${token}` }
        });

        if (response.data.success) {
          setSettings(response.data.settings);
          localStorage.setItem('systemSettings', JSON.stringify(response.data.settings));
          setMessage({ type: 'success', text: 'Settings reset to defaults' });
          applyThemeChanges(response.data.settings);
        }
      } catch (err) {
        console.error('Failed to reset settings:', err);
        setMessage({ type: 'error', text: 'Failed to reset settings' });
      }
    }
  };

  const applyThemeChanges = (newSettings) => {
    // Apply theme to document
    document.documentElement.setAttribute('data-theme', newSettings.theme);
    
    // Apply primary color as CSS variable
    document.documentElement.style.setProperty('--primary-color', newSettings.primaryColor);
    
    // You can add more theme application logic here
    if (newSettings.theme === 'dark') {
      document.body.classList.add('dark-theme');
    } else {
      document.body.classList.remove('dark-theme');
    }
  };

  const testEmailNotification = async () => {
    try {
      const token = getToken();
      const response = await axios.post(`${API_URL}/settings/test-email`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        setMessage({ type: 'success', text: 'Test email sent successfully!' });
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to send test email' });
    }
  };

  if (loading) {
    return (
      <>
        <Header />
        <div className={styles.settingsPage}>
          <div className={styles.whiteContainer}>
            <div className={styles.loadingContainer}>
              <FaSync className={styles.spinner} />
              <p>Loading settings...</p>
            </div>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header />
      <div className={styles.settingsPage}>
        <div className={styles.whiteContainer}>
          
          {/* Header */}
          <div className={styles.header}>
            <button className={styles.backBtn} onClick={() => navigate(-1)}>
              <FaArrowLeft /> Back
            </button>
            <h1 className={styles.pageTitle}>
              <FaCog /> System Settings
            </h1>
            <button className={styles.resetBtn} onClick={handleReset}>
              Reset to Default
            </button>
          </div>

          {/* Message */}
          {message.text && (
            <div className={`${styles.message} ${styles[message.type]}`}>
              {message.type === 'success' && <FaCheckCircle />}
              {message.type === 'error' && <FaExclamationCircle />}
              {message.type === 'warning' && <FaExclamationCircle />}
              {message.type === 'info' && <FaSync />}
              {message.text}
            </div>
          )}

          {/* Settings Form */}
          <form onSubmit={handleSubmit} className={styles.settingsForm}>
            
            {/* General Settings */}
            <div className={styles.settingsSection}>
              <h2>General Settings</h2>
              
              <div className={styles.formGrid}>
                <div className={styles.formGroup}>
                  <label>Site Name</label>
                  <input
                    type="text"
                    name="siteName"
                    value={settings.siteName}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className={styles.formGroup}>
                  <label>Items Per Page</label>
                  <select 
                    name="itemsPerPage" 
                    value={settings.itemsPerPage} 
                    onChange={handleChange}
                  >
                    <option value="5">5</option>
                    <option value="10">10</option>
                    <option value="20">20</option>
                    <option value="50">50</option>
                    <option value="100">100</option>
                  </select>
                </div>

                <div className={styles.formGroup}>
                  <label>Date Format</label>
                  <select 
                    name="dateFormat" 
                    value={settings.dateFormat} 
                    onChange={handleChange}
                  >
                    <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                    <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                    <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                  </select>
                </div>

                <div className={styles.formGroup}>
                  <label>Time Format</label>
                  <select 
                    name="timeFormat" 
                    value={settings.timeFormat} 
                    onChange={handleChange}
                  >
                    <option value="12h">12 Hour (AM/PM)</option>
                    <option value="24h">24 Hour</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Theme Settings */}
            <div className={styles.settingsSection}>
              <h2><FaPalette /> Theme Settings</h2>
              
              <div className={styles.formGrid}>
                <div className={styles.formGroup}>
                  <label>Theme</label>
                  <select 
                    name="theme" 
                    value={settings.theme} 
                    onChange={handleChange}
                  >
                    <option value="light">Light</option>
                    <option value="dark">Dark</option>
                    <option value="system">System Default</option>
                  </select>
                </div>

                <div className={styles.formGroup}>
                  <label>Primary Color</label>
                  <div className={styles.colorInput}>
                    <input
                      type="color"
                      name="primaryColor"
                      value={settings.primaryColor}
                      onChange={handleChange}
                    />
                    <span>{settings.primaryColor}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Notification Settings */}
            <div className={styles.settingsSection}>
              <h2><FaBell /> Notification Settings</h2>
              
              <div className={styles.checkboxGroup}>
                <label className={styles.checkbox}>
                  <input
                    type="checkbox"
                    name="emailNotifications"
                    checked={settings.emailNotifications}
                    onChange={handleChange}
                  />
                  <span>Enable Email Notifications</span>
                </label>

                <label className={styles.checkbox}>
                  <input
                    type="checkbox"
                    name="systemNotifications"
                    checked={settings.systemNotifications}
                    onChange={handleChange}
                  />
                  <span>Enable System Notifications</span>
                </label>

                {settings.emailNotifications && (
                  <button 
                    type="button" 
                    className={styles.testBtn}
                    onClick={testEmailNotification}
                  >
                    Test Email Configuration
                  </button>
                )}
              </div>
            </div>

            {/* Security Settings */}
            <div className={styles.settingsSection}>
              <h2><FaGlobe /> Security Settings</h2>
              
              <div className={styles.formGrid}>
                <div className={styles.formGroup}>
                  <label>Session Timeout (minutes)</label>
                  <input
                    type="number"
                    name="sessionTimeout"
                    value={settings.sessionTimeout}
                    onChange={handleChange}
                    min="5"
                    max="120"
                  />
                </div>

                <div className={styles.formGroup}>
                  <label>Max Login Attempts</label>
                  <input
                    type="number"
                    name="maxLoginAttempts"
                    value={settings.maxLoginAttempts}
                    onChange={handleChange}
                    min="3"
                    max="10"
                  />
                </div>
              </div>
            </div>

            {/* System Settings */}
            <div className={styles.settingsSection}>
              <h2><FaGlobe /> System Settings</h2>
              
              <div className={styles.checkboxGroup}>
                <label className={styles.checkbox}>
                  <input
                    type="checkbox"
                    name="maintenanceMode"
                    checked={settings.maintenanceMode}
                    onChange={handleChange}
                  />
                  <span>Maintenance Mode</span>
                </label>
                <small className={styles.hint}>
                  When enabled, only admins can access the system
                </small>

                <label className={styles.checkbox}>
                  <input
                    type="checkbox"
                    name="debugMode"
                    checked={settings.debugMode}
                    onChange={handleChange}
                  />
                  <span>Debug Mode</span>
                </label>
                <small className={styles.hint}>
                  Shows detailed error messages for troubleshooting
                </small>

                <label className={styles.checkbox}>
                  <input
                    type="checkbox"
                    name="autoBackup"
                    checked={settings.autoBackup}
                    onChange={handleChange}
                  />
                  <span>Automatic Backup</span>
                </label>
                
                {settings.autoBackup && (
                  <div className={styles.formGroup}>
                    <label>Backup Frequency</label>
                    <select 
                      name="backupFrequency" 
                      value={settings.backupFrequency} 
                      onChange={handleChange}
                    >
                      <option value="hourly">Hourly</option>
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                      <option value="monthly">Monthly</option>
                    </select>
                  </div>
                )}
              </div>
            </div>

            {/* Form Actions */}
            <div className={styles.formActions}>
              <button type="button" className={styles.cancelBtn} onClick={() => navigate(-1)}>
                Cancel
              </button>
              <button type="submit" className={styles.saveBtn} disabled={saving}>
                <FaSave /> {saving ? 'Saving...' : 'Save Settings'}
              </button>
            </div>
          </form>
        </div>
      </div>
      <Footer />
    </>
  );
};

export default Settings;
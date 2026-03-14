// frontend/src/pages/AdminProfile.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Header from '../components/header';
import Footer from '../components/footer';
import {
  FaUser, FaEnvelope, FaKey, FaShieldAlt, FaHistory,
  FaSave, FaTimes, FaPlus, FaEye, FaEyeSlash, FaEdit, FaTrash,
  FaCheckCircle, FaExclamationCircle, FaUserPlus, FaUsers,
  FaSearch, FaFilter, FaSync, FaLock, FaUnlock
} from 'react-icons/fa';
import styles from '../styles/adminProfile.module.css';

const API_URL = 'http://localhost:5000/api';

const AdminProfile = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('profile');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  
  // Current admin data
  const [adminData, setAdminData] = useState({
    id: '',
    firstName: '',
    lastName: '',
    email: '',
    role: 'admin',
  });

  // All admins list
  const [allAdmins, setAllAdmins] = useState([]);
  const [filteredAdmins, setFilteredAdmins] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedAdmin, setSelectedAdmin] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [adminToDelete, setAdminToDelete] = useState(null);

  // New admin form
  const [newAdmin, setNewAdmin] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'admin',
    isActive: true
  });

  // Edit admin form
  const [editAdmin, setEditAdmin] = useState({
    id: '',
    firstName: '',
    lastName: '',
    email: '',
    role: '',
    isActive: true
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [passwordStrength, setPasswordStrength] = useState({ score: 0, feedback: '' });
  const [pendingActivities, setPendingActivities] = useState([]);

  const getToken = () => localStorage.getItem('token') || sessionStorage.getItem('token');

  useEffect(() => {
    fetchCurrentAdmin();
    fetchAllAdmins();
    loadPendingActivities();
  }, []);

  useEffect(() => {
    // Filter admins based on search term
    if (searchTerm.trim() === '') {
      setFilteredAdmins(allAdmins);
    } else {
      const filtered = allAdmins.filter(admin => 
        admin.firstName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        admin.lastName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        admin.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        `${admin.firstName} ${admin.lastName}`.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredAdmins(filtered);
    }
  }, [searchTerm, allAdmins]);

  const loadPendingActivities = () => {
    const pending = JSON.parse(localStorage.getItem('pendingActivities') || '[]');
    setPendingActivities(pending);
  };

  const fetchCurrentAdmin = async () => {
    setLoading(true);
    try {
      const token = getToken();
      if (!token) { navigate('/login'); return; }

      const userStr = localStorage.getItem('user') || sessionStorage.getItem('user');
      if (userStr) {
        const user = JSON.parse(userStr);
        const nameParts = user.name ? user.name.split(' ') : ['', ''];
        setAdminData({
          id: user.id,
          firstName: nameParts[0] || '',
          lastName: nameParts.slice(1).join(' ') || '',
          email: user.email || '',
          role: user.role || 'admin',
        });
      }
    } catch (error) {
      console.error('Error fetching admin data:', error);
      setMessage({ type: 'error', text: 'Failed to load profile data' });
    } finally {
      setLoading(false);
    }
  };

  const fetchAllAdmins = async () => {
    try {
      const token = getToken();
      const response = await axios.get(`${API_URL}/admin/users`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        setAllAdmins(response.data.users);
        setFilteredAdmins(response.data.users);
      }
    } catch (error) {
      console.error('Error fetching admins:', error);
      setMessage({ type: 'error', text: 'Failed to load admins list' });
    }
  };

  const handleProfileChange = (e) => {
    const { name, value } = e.target;
    setAdminData(prev => ({ ...prev, [name]: value }));
  };

  const handleNewAdminChange = (e) => {
    const { name, value, type, checked } = e.target;
    setNewAdmin(prev => ({ 
      ...prev, 
      [name]: type === 'checkbox' ? checked : value 
    }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
    if (name === 'password') checkPasswordStrength(value);
  };

  const handleEditAdminChange = (e) => {
    const { name, value, type, checked } = e.target;
    setEditAdmin(prev => ({ 
      ...prev, 
      [name]: type === 'checkbox' ? checked : value 
    }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
  };

  const checkPasswordStrength = (password) => {
    let score = 0;
    if (password.length >= 8) score += 1;
    if (password.match(/[a-z]/)) score += 1;
    if (password.match(/[A-Z]/)) score += 1;
    if (password.match(/[0-9]/)) score += 1;
    if (password.match(/[^a-zA-Z0-9]/)) score += 1;

    let feedback = '';
    if (password.length < 8) feedback = 'Password must be at least 8 characters';
    else if (score < 3) feedback = 'Weak password - add uppercase, numbers, or special characters';
    else if (score < 4) feedback = 'Medium strength - could be stronger';
    else feedback = 'Strong password';

    setPasswordStrength({ score, feedback });
  };

  const validateNewAdmin = () => {
    const newErrors = {};
    if (!newAdmin.firstName.trim()) newErrors.firstName = 'First name is required';
    if (!newAdmin.lastName.trim()) newErrors.lastName = 'Last name is required';
    if (!newAdmin.email.trim()) newErrors.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(newAdmin.email)) newErrors.email = 'Email is invalid';
    if (!newAdmin.password) newErrors.password = 'Password is required';
    else if (newAdmin.password.length < 8) newErrors.password = 'Password must be at least 8 characters';
    if (newAdmin.password !== newAdmin.confirmPassword) newErrors.confirmPassword = 'Passwords do not match';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateEditAdmin = () => {
    const newErrors = {};
    if (!editAdmin.firstName.trim()) newErrors.firstName = 'First name is required';
    if (!editAdmin.lastName.trim()) newErrors.lastName = 'Last name is required';
    if (!editAdmin.email.trim()) newErrors.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(editAdmin.email)) newErrors.email = 'Email is invalid';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const logActivity = async (description) => {
    try {
      const token = getToken();
      await axios.post(`${API_URL}/admin/activities`, {
        userId: adminData.id, actionType: 'admin', description, link: '/admin-profile'
      }, { headers: { Authorization: `Bearer ${token}` } });
    } catch (error) {
      const pending = JSON.parse(localStorage.getItem('pendingActivities') || '[]');
      pending.push({ userId: adminData.id, description, timestamp: new Date().toISOString() });
      localStorage.setItem('pendingActivities', JSON.stringify(pending));
      setPendingActivities(pending);
    }
  };

  const syncPendingActivities = async () => {
    if (pendingActivities.length === 0) return;
    const token = getToken();
    const synced = [], failed = [];
    for (const activity of pendingActivities) {
      try {
        await axios.post(`${API_URL}/admin/activities`, {
          userId: activity.userId, actionType: 'admin', description: activity.description, link: '/admin-profile'
        }, { headers: { Authorization: `Bearer ${token}` } });
        synced.push(activity);
      } catch { failed.push(activity); }
    }
    localStorage.setItem('pendingActivities', JSON.stringify(failed));
    setPendingActivities(failed);
    if (synced.length > 0) {
      setMessage({ type: 'success', text: `Synced ${synced.length} pending activities` });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    }
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage({ type: '', text: '' });
    try {
      const token = getToken();
      const fullName = `${adminData.firstName} ${adminData.lastName}`.trim();
      const response = await axios.put(`${API_URL}/admin/users/${adminData.id}`, {
        name: fullName, email: adminData.email
      }, { headers: { Authorization: `Bearer ${token}` } });

      if (response.data.success) {
        const userStr = localStorage.getItem('user') || sessionStorage.getItem('user');
        if (userStr) {
          const user = JSON.parse(userStr);
          user.name = fullName; user.email = adminData.email;
          if (localStorage.getItem('user')) localStorage.setItem('user', JSON.stringify(user));
          else sessionStorage.setItem('user', JSON.stringify(user));
        }
        setMessage({ type: 'success', text: 'Profile updated successfully!' });
        await logActivity('Updated profile');
        await syncPendingActivities();
        setTimeout(() => setMessage({ type: '', text: '' }), 3000);
      }
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Failed to update profile' });
    } finally {
      setSaving(false);
    }
  };

  const handleAddAdmin = async (e) => {
    e.preventDefault();
    if (!validateNewAdmin()) return;
    setSaving(true);
    setMessage({ type: '', text: '' });
    try {
      const token = getToken();
      const fullName = `${newAdmin.firstName} ${newAdmin.lastName}`.trim();
      const response = await axios.post(`${API_URL}/admin/register`, {
        name: fullName, 
        email: newAdmin.email, 
        password: newAdmin.password, 
        role: newAdmin.role,
        isActive: newAdmin.isActive
      }, { headers: { Authorization: `Bearer ${token}` } });

      if (response.data.success) {
        setMessage({ type: 'success', text: 'New admin registered successfully!' });
        setNewAdmin({ firstName: '', lastName: '', email: '', password: '', confirmPassword: '', role: 'admin', isActive: true });
        setPasswordStrength({ score: 0, feedback: '' });
        setErrors({});
        await logActivity(`Added new admin: ${fullName}`);
        await syncPendingActivities();
        fetchAllAdmins(); // Refresh the list
        setTimeout(() => setMessage({ type: '', text: '' }), 3000);
      }
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Failed to add admin' });
    } finally {
      setSaving(false);
    }
  };

  const handleEditAdmin = (admin) => {
    const nameParts = admin.name ? admin.name.split(' ') : ['', ''];
    setEditAdmin({
      id: admin.id,
      firstName: nameParts[0] || '',
      lastName: nameParts.slice(1).join(' ') || '',
      email: admin.email || '',
      role: admin.role || 'admin',
      isActive: admin.isActive !== undefined ? admin.isActive : true
    });
    setShowEditModal(true);
  };

  const handleUpdateAdmin = async (e) => {
    e.preventDefault();
    if (!validateEditAdmin()) return;
    setSaving(true);
    setMessage({ type: '', text: '' });
    try {
      const token = getToken();
      const fullName = `${editAdmin.firstName} ${editAdmin.lastName}`.trim();
      const response = await axios.put(`${API_URL}/admin/users/${editAdmin.id}`, {
        name: fullName,
        email: editAdmin.email,
        role: editAdmin.role,
        isActive: editAdmin.isActive
      }, { headers: { Authorization: `Bearer ${token}` } });

      if (response.data.success) {
        setMessage({ type: 'success', text: 'Admin updated successfully!' });
        setShowEditModal(false);
        await logActivity(`Updated admin: ${fullName}`);
        await syncPendingActivities();
        fetchAllAdmins(); // Refresh the list
        setTimeout(() => setMessage({ type: '', text: '' }), 3000);
      }
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Failed to update admin' });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteClick = (admin) => {
    setAdminToDelete(admin);
    setShowDeleteModal(true);
  };

  const handleDeleteAdmin = async () => {
    if (!adminToDelete) return;
    
    // Prevent deleting yourself
    if (adminToDelete.id === adminData.id) {
      setMessage({ type: 'error', text: 'You cannot delete your own account' });
      setShowDeleteModal(false);
      setAdminToDelete(null);
      return;
    }

    setSaving(true);
    try {
      const token = getToken();
      const response = await axios.delete(`${API_URL}/admin/users/${adminToDelete.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        setMessage({ type: 'success', text: `Admin ${adminToDelete.name} deleted successfully!` });
        setShowDeleteModal(false);
        setAdminToDelete(null);
        await logActivity(`Deleted admin: ${adminToDelete.name}`);
        await syncPendingActivities();
        fetchAllAdmins(); // Refresh the list
        setTimeout(() => setMessage({ type: '', text: '' }), 3000);
      }
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Failed to delete admin' });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (admin) => {
    if (admin.id === adminData.id) {
      setMessage({ type: 'error', text: 'You cannot change your own status' });
      return;
    }

    try {
      const token = getToken();
      const newStatus = !admin.isActive;
      const response = await axios.put(`${API_URL}/admin/users/${admin.id}/status`, {
        isActive: newStatus
      }, { headers: { Authorization: `Bearer ${token}` } });

      if (response.data.success) {
        setMessage({ type: 'success', text: `Admin ${admin.name} ${newStatus ? 'activated' : 'deactivated'} successfully!` });
        await logActivity(`${newStatus ? 'Activated' : 'Deactivated'} admin: ${admin.name}`);
        await syncPendingActivities();
        fetchAllAdmins(); // Refresh the list
        setTimeout(() => setMessage({ type: '', text: '' }), 3000);
      }
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Failed to update status' });
    }
  };

  const getStrengthColor = () => {
    const { score } = passwordStrength;
    if (score === 0) return '#e5e7eb';
    if (score < 3) return '#ef4444';
    if (score < 4) return '#f59e0b';
    return '#10b981';
  };

  const getStrengthWidth = () => `${(passwordStrength.score / 5) * 100}%`;

  if (loading) {
    return (
      <>
        <Header />
        <div className={styles.loadingContainer}>
          <div className={styles.loadingSpinner}></div>
          <p>Loading profile...</p>
        </div>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header />
      <div className={styles.profilePage}>
        <div className={styles.whiteContainer}>

          <div className={styles.header}>
            <h1 className={styles.pageTitle}>
               Admin Management
            </h1>
            
          </div>

          <div className={styles.tabNav}>
            <button
              className={`${styles.tabButton} ${activeTab === 'profile' ? styles.tabActive : ''}`}
              onClick={() => setActiveTab('profile')}>
              <FaUser /> My Profile
            </button>
            <button
              className={`${styles.tabButton} ${activeTab === 'add-admin' ? styles.tabActive : ''}`}
              onClick={() => setActiveTab('add-admin')}>
              <FaUserPlus /> Add Admin
            </button>
            <button
              className={`${styles.tabButton} ${activeTab === 'manage-admins' ? styles.tabActive : ''}`}
              onClick={() => setActiveTab('manage-admins')}>
              <FaUsers /> Manage Admins
            </button>
          </div>

          {message.text && (
            <div className={`${styles.message} ${message.type === 'success' ? styles.success : styles.errorMsg}`}>
              {message.type === 'success' ? <FaCheckCircle /> : <FaExclamationCircle />}
              {message.text}
            </div>
          )}

          {/* ===== MY PROFILE TAB ===== */}
          {activeTab === 'profile' && (
            <div className={styles.profileSection}>
              <h2>Personal Information</h2>

              <form onSubmit={handleProfileSubmit} className={styles.profileForm}>
                <div className={styles.formRow}>
                  <div className={styles.formGroup}>
                    <label>First Name</label>
                    <input type="text" name="firstName" value={adminData.firstName}
                      onChange={handleProfileChange} placeholder="Enter first name" />
                  </div>
                  <div className={styles.formGroup}>
                    <label>Last Name</label>
                    <input type="text" name="lastName" value={adminData.lastName}
                      onChange={handleProfileChange} placeholder="Enter last name" />
                  </div>
                </div>

                <div className={styles.formGroup}>
                  <label>Email Address</label>
                  <input type="email" name="email" value={adminData.email}
                    onChange={handleProfileChange} placeholder="Enter email address"
                    readOnly className={styles.readonlyInput} />
                  <small className={styles.inputHint}>Email cannot be changed</small>
                </div>

                <div className={styles.formGroup}>
                  <label>Role</label>
                  <input type="text" value={adminData.role} readOnly
                    className={styles.readonlyInput} />
                </div>

                <div className={styles.formActions}>
                  <button type="button" className={styles.cancelBtn}
                    onClick={fetchCurrentAdmin} disabled={saving}>
                    <FaTimes /> Cancel
                  </button>
                  <button type="submit" className={styles.saveBtn} disabled={saving}>
                    <FaSave /> {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ===== ADD ADMIN TAB ===== */}
          {activeTab === 'add-admin' && (
            <div className={styles.addAdminSection}>
              <h2>Add New Administrator</h2>
              <p className={styles.sectionDescription}>
                Register a new administrator to manage the system
              </p>

              <form onSubmit={handleAddAdmin} className={styles.addAdminForm}>
                <div className={styles.formRow}>
                  <div className={styles.formGroup}>
                    <label>First Name *</label>
                    <input type="text" name="firstName" value={newAdmin.firstName}
                      onChange={handleNewAdminChange} placeholder="Enter first name"
                      className={errors.firstName ? styles.inputError : ''} />
                    {errors.firstName && <span className={styles.errorMessage}>{errors.firstName}</span>}
                  </div>
                  <div className={styles.formGroup}>
                    <label>Last Name *</label>
                    <input type="text" name="lastName" value={newAdmin.lastName}
                      onChange={handleNewAdminChange} placeholder="Enter last name"
                      className={errors.lastName ? styles.inputError : ''} />
                    {errors.lastName && <span className={styles.errorMessage}>{errors.lastName}</span>}
                  </div>
                </div>

                <div className={styles.formGroup}>
                  <label>Email Address *</label>
                  <input type="email" name="email" value={newAdmin.email}
                    onChange={handleNewAdminChange} placeholder="Enter email address"
                    className={errors.email ? styles.inputError : ''} />
                  {errors.email && <span className={styles.errorMessage}>{errors.email}</span>}
                </div>

                <div className={styles.formRow}>
                  <div className={styles.formGroup}>
                    <label>Password (at least 8 characters) *</label>
                    <div className={styles.passwordInput}>
                      <input type={showPassword ? 'text' : 'password'} name="password"
                        value={newAdmin.password} onChange={handleNewAdminChange}
                        placeholder="Enter password"
                        className={errors.password ? styles.inputError : ''} />
                      <button type="button" className={styles.passwordToggle}
                        onClick={() => setShowPassword(!showPassword)}>
                        {showPassword ? <FaEyeSlash /> : <FaEye />}
                      </button>
                    </div>
                    {newAdmin.password && (
                      <div className={styles.strengthMeter}>
                        <div className={styles.strengthBar}>
                          <div className={styles.strengthFill}
                            style={{ width: getStrengthWidth(), backgroundColor: getStrengthColor() }} />
                        </div>
                        <span className={styles.strengthText}>{passwordStrength.feedback}</span>
                      </div>
                    )}
                    {errors.password && <span className={styles.errorMessage}>{errors.password}</span>}
                  </div>

                  <div className={styles.formGroup}>
                    <label>Confirm Password *</label>
                    <div className={styles.passwordInput}>
                      <input type={showConfirmPassword ? 'text' : 'password'} name="confirmPassword"
                        value={newAdmin.confirmPassword} onChange={handleNewAdminChange}
                        placeholder="Confirm password"
                        className={errors.confirmPassword ? styles.inputError : ''} />
                      <button type="button" className={styles.passwordToggle}
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}>
                        {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
                      </button>
                    </div>
                    {errors.confirmPassword && <span className={styles.errorMessage}>{errors.confirmPassword}</span>}
                  </div>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.checkboxLabel}>
                    <input
                      type="checkbox"
                      name="isActive"
                      checked={newAdmin.isActive}
                      onChange={handleNewAdminChange}
                    />
                    <span>Account Active (can login immediately)</span>
                  </label>
                </div>

                <div className={styles.formActions}>
                  <button type="button" className={styles.cancelBtn} disabled={saving}
                    onClick={() => {
                      setNewAdmin({ firstName: '', lastName: '', email: '', password: '', confirmPassword: '', role: 'admin', isActive: true });
                      setErrors({});
                      setPasswordStrength({ score: 0, feedback: '' });
                    }}>
                    <FaTimes /> Clear
                  </button>
                  <button type="submit" className={styles.saveBtn} disabled={saving}>
                    <FaSave /> {saving ? 'Adding...' : 'Add Admin'}
                  </button>
                </div>
              </form>

              <div className={styles.passwordRequirements}>
                <h4>Password Requirements:</h4>
                <ul>
                  <li className={newAdmin.password.length >= 8 ? styles.valid : ''}>✓ At least 8 characters</li>
                  <li className={/[a-z]/.test(newAdmin.password) ? styles.valid : ''}>✓ At least one lowercase letter</li>
                  <li className={/[A-Z]/.test(newAdmin.password) ? styles.valid : ''}>✓ At least one uppercase letter</li>
                  <li className={/[0-9]/.test(newAdmin.password) ? styles.valid : ''}>✓ At least one number</li>
                  <li className={/[^a-zA-Z0-9]/.test(newAdmin.password) ? styles.valid : ''}>✓ At least one special character</li>
                </ul>
              </div>
            </div>
          )}

          {/* ===== MANAGE ADMINS TAB ===== */}
          {activeTab === 'manage-admins' && (
            <div className={styles.manageAdminsSection}>
              <h2>Manage Administrators</h2>
              
              <div className={styles.searchBar}>
                <FaSearch className={styles.searchIcon} />
                <input
                  type="text"
                  placeholder="Search by name or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className={styles.searchInput}
                />
              </div>

              <div className={styles.adminsTableContainer}>
                <table className={styles.adminsTable}>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                    
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAdmins.length > 0 ? (
                      filteredAdmins.map(admin => (
                        <tr key={admin.id} className={admin.id === adminData.id ? styles.currentUser : ''}>
                          <td>
                            <div className={styles.adminName}>
                              <div className={styles.adminAvatar}>
                                {admin.name?.charAt(0) || 'A'}
                              </div>
                              {admin.name}
                              {admin.id === adminData.id && <span className={styles.youBadge}>(You)</span>}
                            </div>
                          </td>
                          <td>{admin.email}</td>
                          <td>
                            <span className={`${styles.roleBadge} ${styles[admin.role]}`}>
                              {admin.role}
                            </span>
                          </td>
                          
                          <td>
                            <div className={styles.actionButtons}>
                              <button
                                className={styles.editBtn}
                                onClick={() => handleEditAdmin(admin)}
                                title="Edit admin"
                              >
                                <FaEdit />
                              </button>
                              
                              {admin.id !== adminData.id && (
                                <>                                  
                                  <button
                                    className={styles.deleteBtn}
                                    onClick={() => handleDeleteClick(admin)}
                                    title="Delete admin"
                                  >
                                    <FaTrash />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="5" className={styles.noData}>
                          No administrators found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Edit Admin Modal */}
          {showEditModal && (
            <div className={styles.modalOverlay}>
              <div className={styles.modal}>
                <div className={styles.modalHeader}>
                  <h3>Edit Administrator</h3>
                  <button className={styles.closeBtn} onClick={() => setShowEditModal(false)}>
                    <FaTimes />
                  </button>
                </div>
                
                <form onSubmit={handleUpdateAdmin} className={styles.modalForm}>
                  <div className={styles.formRow}>
                    <div className={styles.formGroup}>
                      <label>First Name *</label>
                      <input
                        type="text"
                        name="firstName"
                        value={editAdmin.firstName}
                        onChange={handleEditAdminChange}
                        className={errors.firstName ? styles.inputError : ''}
                      />
                      {errors.firstName && <span className={styles.errorMessage}>{errors.firstName}</span>}
                    </div>
                    <div className={styles.formGroup}>
                      <label>Last Name *</label>
                      <input
                        type="text"
                        name="lastName"
                        value={editAdmin.lastName}
                        onChange={handleEditAdminChange}
                        className={errors.lastName ? styles.inputError : ''}
                      />
                      {errors.lastName && <span className={styles.errorMessage}>{errors.lastName}</span>}
                    </div>
                  </div>

                  <div className={styles.formGroup}>
                    <label>Email *</label>
                    <input
                      type="email"
                      name="email"
                      value={editAdmin.email}
                      onChange={handleEditAdminChange}
                      className={errors.email ? styles.inputError : ''}
                    />
                    {errors.email && <span className={styles.errorMessage}>{errors.email}</span>}
                  </div>

                  <div className={styles.formGroup}>
                    <label>Role</label>
                    <select
                      name="role"
                      value={editAdmin.role}
                      onChange={handleEditAdminChange}
                      className={styles.formSelect}
                    >
                      <option value="admin">Admin</option>
                      <option value="super-admin">Super Admin</option>
                     
                    </select>
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.checkboxLabel}>
                      <input
                        type="checkbox"
                        name="isActive"
                        checked={editAdmin.isActive}
                        onChange={handleEditAdminChange}
                      />
                      <span>Account Active</span>
                    </label>
                  </div>

                  <div className={styles.modalActions}>
                    <button type="button" className={styles.cancelBtn} onClick={() => setShowEditModal(false)}>
                      Cancel
                    </button>
                    <button type="submit" className={styles.saveBtn} disabled={saving}>
                      <FaSave /> {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Delete Confirmation Modal */}
          {showDeleteModal && adminToDelete && (
            <div className={styles.modalOverlay}>
              <div className={styles.modal}>
                <div className={styles.modalHeader}>
                  <h3>Confirm Delete</h3>
                  <button className={styles.closeBtn} onClick={() => setShowDeleteModal(false)}>
                    <FaTimes />
                  </button>
                </div>
                
                <div className={styles.modalContent}>
                  <FaExclamationCircle className={styles.warningIcon} />
                  <p>Are you sure you want to delete administrator <strong>{adminToDelete.name}</strong>?</p>
                  <p className={styles.warningText}>This action cannot be undone.</p>
                </div>

                <div className={styles.modalActions}>
                  <button type="button" className={styles.cancelBtn} onClick={() => setShowDeleteModal(false)}>
                    Cancel
                  </button>
                  <button type="button" className={styles.deleteConfirmBtn} onClick={handleDeleteAdmin} disabled={saving}>
                    <FaTrash /> {saving ? 'Deleting...' : 'Delete Admin'}
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className={styles.footer}>
            <p>KDU - Student Management System</p>
            <p className={styles.footerDescription}>
              Manage all student activities with our comprehensive platform for secure administration,
              course management, and audit logs.
            </p>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
};

export default AdminProfile;
// frontend/src/pages/AuditLogs.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Header from '../components/header';
import Footer from '../components/footer';
import {
  FaHistory,
  FaSearch,
  FaDownload,
  FaSync,
  FaUser,
  FaCalendarAlt,
  FaInfoCircle,
  FaChevronLeft,
  FaChevronRight,
  FaExclamationTriangle,
  FaCheckCircle,
  FaTimesCircle
} from 'react-icons/fa';
import styles from '../styles/auditLogs.module.css';

const API_URL = 'http://localhost:5000/api';

const AuditLogs = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [logs, setLogs] = useState([]);
  const [filteredLogs, setFilteredLogs] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [userFilter, setUserFilter] = useState('all');
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    today: 0,
    thisWeek: 0,
    thisMonth: 0
  });
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [totalPages, setTotalPages] = useState(1);

  // Date range
  const [dateRange, setDateRange] = useState({
    start: '',
    end: ''
  });

  const getToken = () => localStorage.getItem('token') || sessionStorage.getItem('token');

  useEffect(() => {
    checkAuthAndFetchData();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [searchTerm, dateFilter, typeFilter, userFilter, dateRange, logs]);

  const checkAuthAndFetchData = async () => {
    const token = getToken();
    
    if (!token) {
      navigate('/login');
      return;
    }

    try {
      await fetchLogs();
      await fetchUsers();
    } catch (error) {
      console.error('Auth failed:', error);
      if (error.response?.status === 401 || error.response?.status === 403) {
        localStorage.removeItem('token');
        sessionStorage.removeItem('token');
        navigate('/login');
      }
    }
  };

  const fetchLogs = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = getToken();
      console.log('Sending token:', token ? `${token.substring(0, 20)}...` : 'No token');
      
      const response = await axios.get(`${API_URL}/history/activities`, {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      console.log('Logs response:', response.data);

      if (response.data.success) {
        // Handle the response structure from your API
        const activities = response.data.activities?.activities || response.data.activities || [];
        const pagination = response.data.activities?.pagination || response.data.pagination || {};
        
        setLogs(activities);
        setFilteredLogs(activities);
        calculateStats(activities);
        setTotalPages(pagination.pages || Math.ceil(activities.length / itemsPerPage) || 1);
      }
    } catch (error) {
      console.error('Error fetching logs:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
        headers: error.config?.headers
      });
      setError(error.response?.data?.message || 'Failed to load audit logs');
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const token = getToken();
      const response = await axios.get(`${API_URL}/admin/users`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        setUsers(response.data.users || []);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };

  const calculateStats = (logsData) => {
    const now = new Date();
    const today = new Date(now.setHours(0, 0, 0, 0));
    const weekAgo = new Date(now.setDate(now.getDate() - 7));
    const monthAgo = new Date(now.setMonth(now.getMonth() - 1));

    setStats({
      total: logsData.length,
      today: logsData.filter(log => new Date(log.timestamp) >= today).length,
      thisWeek: logsData.filter(log => new Date(log.timestamp) >= weekAgo).length,
      thisMonth: logsData.filter(log => new Date(log.timestamp) >= monthAgo).length
    });
  };

  const applyFilters = () => {
    let filtered = [...logs];

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(log =>
        log.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.user?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.action?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Type filter
    if (typeFilter !== 'all') {
      filtered = filtered.filter(log => log.type === typeFilter);
    }

    // User filter
    if (userFilter !== 'all') {
      filtered = filtered.filter(log => log.user === userFilter);
    }

    // Date filters
    const now = new Date();
    if (dateFilter === 'today') {
      const today = new Date(now.setHours(0, 0, 0, 0));
      filtered = filtered.filter(log => new Date(log.timestamp) >= today);
    } else if (dateFilter === 'week') {
      const weekAgo = new Date(now.setDate(now.getDate() - 7));
      filtered = filtered.filter(log => new Date(log.timestamp) >= weekAgo);
    } else if (dateFilter === 'month') {
      const monthAgo = new Date(now.setMonth(now.getMonth() - 1));
      filtered = filtered.filter(log => new Date(log.timestamp) >= monthAgo);
    }

    // Date range filter
    if (dateRange.start && dateRange.end) {
      const start = new Date(dateRange.start).setHours(0, 0, 0, 0);
      const end = new Date(dateRange.end).setHours(23, 59, 59, 999);
      filtered = filtered.filter(log => {
        const logDate = new Date(log.timestamp).getTime();
        return logDate >= start && logDate <= end;
      });
    }

    setFilteredLogs(filtered);
    setTotalPages(Math.ceil(filtered.length / itemsPerPage) || 1);
    setCurrentPage(1);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    applyFilters();
  };

  const handleRefresh = () => {
    fetchLogs();
    fetchUsers();
  };

  const handleExport = () => {
    if (filteredLogs.length === 0) {
      alert('No logs to export');
      return;
    }

    const headers = ['Timestamp', 'User', 'Action', 'Description', 'Type', 'Status', 'IP Address'];
    const csvRows = [headers.join(',')];

    filteredLogs.forEach(log => {
      const row = [
        new Date(log.timestamp).toLocaleString(),
        log.user || '',
        log.action || '',
        `"${(log.description || '').replace(/"/g, '""')}"`,
        log.type || '',
        log.status || '',
        log.ip || ''
      ];
      csvRows.push(row.join(','));
    });

    const csvContent = csvRows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-logs-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const clearFilters = () => {
    setSearchTerm('');
    setDateFilter('');
    setTypeFilter('all');
    setUserFilter('all');
    setDateRange({ start: '', end: '' });
    setCurrentPage(1);
  };

  const getStatusIcon = (status) => {
    switch(status?.toLowerCase()) {
      case 'success': return <FaCheckCircle className={styles.statusSuccess} />;
      case 'error': return <FaTimesCircle className={styles.statusError} />;
      default: return <FaInfoCircle className={styles.statusInfo} />;
    }
  };

  const getTypeBadgeClass = (type) => {
    switch(type?.toLowerCase()) {
      case 'student': return styles.typeStudent;
      case 'course': return styles.typeCourse;
      case 'user': return styles.typeUser;
      case 'system': return styles.typeSystem;
      case 'auth': return styles.typeAuth;
      default: return styles.typeOther;
    }
  };

  const getActionBadgeClass = (action) => {
    switch(action?.toLowerCase()) {
      case 'create': return styles.actionCreate;
      case 'update': return styles.actionUpdate;
      case 'delete': return styles.actionDelete;
      case 'view': return styles.actionView;
      case 'login': return styles.actionLogin;
      case 'logout': return styles.actionLogout;
      case 'export': return styles.actionExport;
      default: return styles.actionOther;
    }
  };

  // Pagination
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredLogs.slice(indexOfFirstItem, indexOfLastItem);

  if (loading) {
    return (
      <>
        <Header />
        <div className={styles.loadingContainer}>
          <div className={styles.loadingSpinner}></div>
          <p>Loading audit logs...</p>
        </div>
        <Footer />
      </>
    );
  }

  if (error) {
    return (
      <>
        <Header />
        <div className={styles.errorContainer}>
          <FaExclamationTriangle className={styles.errorIcon} />
          <h2>Error</h2>
          <p>{error}</p>
          <button onClick={handleRefresh} className={styles.retryBtn}>
            <FaSync /> Try Again
          </button>
        </div>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header />
      <div className={styles.auditPage}>
        <div className={styles.whiteContainer}>
          
          {/* Header */}
          <div className={styles.header}>
            <div className={styles.headerLeft}>
              <h1 className={styles.pageTitle}>
                Audit Logs
              </h1>
              <p className={styles.pageSubtitle}>
                System activity and audit trail
              </p>
            </div>
            <div className={styles.headerActions}>
              <button className={styles.refreshBtn} onClick={handleRefresh} title="Refresh">
                <FaSync />
              </button>
              <button 
                className={styles.exportBtn} 
                onClick={handleExport} 
                disabled={filteredLogs.length === 0}
              >
                <FaDownload /> Export
              </button>
            </div>
          </div>

          {/* Stats Cards */}
          <div className={styles.statsGrid}>
            <div className={styles.statCard}>
              <div className={styles.statIcon}>
                <FaHistory />
              </div>
              <div className={styles.statContent}>
                <h3>Total Logs</h3>
                <p>{stats.total}</p>
              </div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statIcon}>
                <FaCalendarAlt />
              </div>
              <div className={styles.statContent}>
                <h3>Today</h3>
                <p>{stats.today}</p>
              </div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statIcon}>
                <FaCalendarAlt />
              </div>
              <div className={styles.statContent}>
                <h3>This Week</h3>
                <p>{stats.thisWeek}</p>
              </div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statIcon}>
                <FaCalendarAlt />
              </div>
              <div className={styles.statContent}>
                <h3>This Month</h3>
                <p>{stats.thisMonth}</p>
              </div>
            </div>
          </div>

          {/* Filters */}
          <div className={styles.filtersSection}>
            <form onSubmit={handleSearch} className={styles.searchForm}>
              <FaSearch className={styles.searchIcon} />
              <input
                type="text"
                placeholder="Search by user, action, or description..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className={styles.searchInput}
              />
              <button type="submit" className={styles.searchBtn}>
                Search
              </button>
            </form>

            <div className={styles.filterControls}>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className={styles.filterSelect}
              >
                <option value="all">All Types</option>
                <option value="student">Student</option>
                <option value="course">Course</option>
                <option value="user">User</option>
                <option value="system">System</option>
                <option value="auth">Authentication</option>
              </select>

              <select
                value={userFilter}
                onChange={(e) => setUserFilter(e.target.value)}
                className={styles.filterSelect}
              >
                <option value="all">All Users</option>
                {users.map(user => (
                  <option key={user.id} value={user.email}>
                    {user.name || user.email}
                  </option>
                ))}
              </select>

              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className={styles.filterSelect}
              >
                <option value="">All Time</option>
                <option value="today">Today</option>
                <option value="week">Last 7 Days</option>
                <option value="month">Last 30 Days</option>
              </select>

              <div className={styles.dateRange}>
                <input
                  type="date"
                  value={dateRange.start}
                  onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
                  className={styles.dateInput}
                />
                <span className={styles.dateSeparator}>to</span>
                <input
                  type="date"
                  value={dateRange.end}
                  onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
                  className={styles.dateInput}
                />
              </div>

              <button type="button" className={styles.clearBtn} onClick={clearFilters}>
                Clear
              </button>
            </div>
          </div>

          {/* Table */}
          <div className={styles.tableContainer}>
            <table className={styles.auditTable}>
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>User</th>
                  <th>Action</th>
                  <th>Description</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>IP Address</th>
                </tr>
              </thead>
              <tbody>
                {currentItems.length > 0 ? (
                  currentItems.map((log) => (
                    <tr key={log.id}>
                      <td className={styles.timestampCell}>
                        {new Date(log.timestamp).toLocaleString()}
                      </td>
                      <td>
                        <div className={styles.userCell}>
                          <FaUser className={styles.userIcon} />
                          {log.user}
                        </div>
                      </td>
                      <td>
                        <span className={`${styles.actionBadge} ${getActionBadgeClass(log.action)}`}>
                          {log.action}
                        </span>
                      </td>
                      <td className={styles.descriptionCell}>{log.description}</td>
                      <td>
                        <span className={`${styles.typeBadge} ${getTypeBadgeClass(log.type)}`}>
                          {log.type}
                        </span>
                      </td>
                      <td className={styles.statusCell}>
                        {getStatusIcon(log.status)}
                        <span className={styles.statusText}>{log.status}</span>
                      </td>
                      <td className={styles.ipCell}>{log.ip || 'N/A'}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="7" className={styles.noData}>
                      <FaExclamationTriangle className={styles.noDataIcon} />
                      <p>No audit logs found</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {filteredLogs.length > 0 && (
            <div className={styles.pagination}>
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className={styles.pageBtn}
              >
                <FaChevronLeft />
              </button>
              
              {[...Array(totalPages)].map((_, i) => (
                <button
                  key={i + 1}
                  onClick={() => setCurrentPage(i + 1)}
                  className={`${styles.pageBtn} ${currentPage === i + 1 ? styles.activePage : ''}`}
                >
                  {i + 1}
                </button>
              ))}
              
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className={styles.pageBtn}
              >
                <FaChevronRight />
              </button>
            </div>
          )}

          {/* Footer */}
          <div className={styles.footer}>
            <div className={styles.footerInfo}>
              <p>
                Showing {filteredLogs.length > 0 ? indexOfFirstItem + 1 : 0} to{' '}
                {Math.min(indexOfLastItem, filteredLogs.length)} of {filteredLogs.length} entries
              </p>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
};

export default AuditLogs;
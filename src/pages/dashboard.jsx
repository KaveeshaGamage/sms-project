// src/pages/Dashboard.jsx
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import styles from '../styles/dashboard.module.css';
import Header from '../components/header';
import Footer from '../components/footer';

const API_URL = 'http://localhost:5000/api';

// Helper function to generate unique colors for any number of departments
const getDepartmentColor = (index, departmentName = '') => {
  // Predefined set of distinct colors (15 unique colors)
  const colorPalette = [
    'department-red',
    'department-blue', 
    'department-green',
    'department-purple',
    'department-orange',
    'department-teal',
    'department-yellow',
    'department-pink',
    'department-indigo',
    'department-cyan',
    'department-amber',
    'department-emerald',
    'department-violet',
    'department-rose',
    'department-lime'
  ];
  
  return colorPalette[index % colorPalette.length];
};

const Dashboard = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [stats, setStats] = useState({
    departments: [],
    status: [],
    activities: []
  });
  const [loading, setLoading] = useState(true);

  // Get token from storage
  const getToken = () => {
    return localStorage.getItem('token') || sessionStorage.getItem('token');
  };

  // Fetch real statistics from backend
  useEffect(() => {
    fetchStatistics();
    fetchRecentActivities();
  }, []);

  const fetchStatistics = async () => {
    try {
      const token = getToken();
      console.log('Fetching statistics from:', `${API_URL}/students/statistics`);
      
      const response = await axios.get(`${API_URL}/students/statistics`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      console.log('Statistics response:', response.data);

      if (response.data.success) {
        const data = response.data.data;
        
        // Transform department data for display
        const departments = Object.entries(data.byDepartment || {}).map(([name, deptData], index) => ({
          id: index + 1,
          name: name || `Department ${index + 1}`,
          value: deptData.total || 0,
          color: getDepartmentColor(index, name)
        }));

        // Transform status data for display
        const status = Object.entries(data.byStatus || {}).map(([name, value], index) => ({
          id: index + 1,
          name: name ? name.charAt(0).toUpperCase() + name.slice(1) : 'Unknown',
          value: value || 0,
          color: getStatusColor(name)
        }));

        setStats(prev => ({
          ...prev,
          departments: departments.length > 0 ? departments : getDefaultDepartments(),
          status: status.length > 0 ? status : getDefaultStatus()
        }));
      }
    } catch (error) {
      console.error('Error fetching statistics:', error);
      setStats(prev => ({
        ...prev,
        departments: getDefaultDepartments(),
        status: getDefaultStatus()
      }));
    } finally {
      setLoading(false);
    }
  };

  const fetchRecentActivities = async () => {
    try {
      const token = getToken();
      
      // Fetch from history service - get recent course history activities
      const response = await axios.get(`${API_URL}/course-history/recent?limit=10`, {
        headers: { Authorization: `Bearer ${token}` }
      }).catch(() => ({ data: { success: false } }));

      if (response.data?.success) {
        const activities = response.data.activities || [];
        setStats(prev => ({
          ...prev,
          activities: activities.map(act => ({
            id: act.id,
            type: act.status || 'system',
            title: act.description || `${act.student_name || 'Student'} ${act.action || 'action'} ${act.course_name || ''}`,
            timestamp: act.created_at,
            link: act.student_id ? `/students/${act.student_id}` : '#',
            studentName: act.student_name,
            courseName: act.course_name,
            action: act.action
          }))
        }));
      } else {
        // Try admin activities endpoint as fallback
        const adminResponse = await axios.get(`${API_URL}/admin/activities?limit=5`, {
          headers: { Authorization: `Bearer ${token}` }
        }).catch(() => ({ data: { success: false } }));

        if (adminResponse.data?.success) {
          const activities = adminResponse.data.activities || [];
          setStats(prev => ({
            ...prev,
            activities: activities.map(act => ({
              id: act.id,
              type: act.action_type || 'system',
              title: act.description,
              timestamp: act.created_at,
              link: act.link || '#'
            }))
          }));
        } else {
          // No activities - set empty array, no samples
          setStats(prev => ({
            ...prev,
            activities: []
          }));
        }
      }
    } catch (error) {
      console.error('Error fetching activities:', error);
      setStats(prev => ({
        ...prev,
        activities: []
      }));
    }
  };

  // Enhanced search function
  const handleSearch = async (e) => {
    e.preventDefault();
    setSearchError('');
    
    if (!searchQuery.trim()) {
      setShowSearchResults(false);
      return;
    }

    setSearchLoading(true);
    setShowSearchResults(true);

    try {
      const token = getToken();
      console.log('Searching for:', searchQuery);
      
      const results = [];
      const searchTerm = searchQuery.toLowerCase();

      // Search in students
      try {
        // Try multiple search approaches
        const studentEndpoints = [
          `${API_URL}/students/search?q=${encodeURIComponent(searchTerm)}`,
          `${API_URL}/students?search=${encodeURIComponent(searchTerm)}`,
          `${API_URL}/students/filter?name=${encodeURIComponent(searchTerm)}`,
          `${API_URL}/students`
        ];

        for (const endpoint of studentEndpoints) {
          try {
            const studentsRes = await axios.get(endpoint, {
              headers: { Authorization: `Bearer ${token}` }
            });
            
            if (studentsRes.data?.success) {
              let students = [];
              
              // Handle different response structures
              if (Array.isArray(studentsRes.data.students)) {
                students = studentsRes.data.students;
              } else if (Array.isArray(studentsRes.data.data?.students)) {
                students = studentsRes.data.data.students;
              } else if (Array.isArray(studentsRes.data)) {
                students = studentsRes.data;
              }

              // Filter locally if API doesn't support search
              const filteredStudents = students.filter(student => {
                const studentName = (student.name || `${student.firstName || ''} ${student.lastName || ''}`).toLowerCase();
                const studentId = (student.studentId || student.student_id || '').toLowerCase();
                const studentEmail = (student.email || '').toLowerCase();
                
                return studentName.includes(searchTerm) || 
                       studentId.includes(searchTerm) || 
                       studentEmail.includes(searchTerm);
              });

              filteredStudents.forEach(student => {
                results.push({
                  id: student.id,
                  type: 'student',
                  title: student.name || `${student.firstName || ''} ${student.lastName || ''}`.trim(),
                  subtitle: student.studentId || student.student_id || `ID: ${student.id}`,
                  email: student.email,
                  department: student.department,
                  link: `/student/${student.id}`
                });
              });
              
              if (filteredStudents.length > 0) break;
            }
          } catch (err) {
            console.log(`Student search failed for ${endpoint}:`, err.message);
          }
        }
      } catch (err) {
        console.log('Students search error:', err.message);
      }

      // Search in courses
      try {
        const courseEndpoints = [
          `${API_URL}/courses/search?q=${encodeURIComponent(searchTerm)}`,
          `${API_URL}/courses?search=${encodeURIComponent(searchTerm)}`,
          `${API_URL}/courses/filter?name=${encodeURIComponent(searchTerm)}`,
          `${API_URL}/courses`
        ];

        for (const endpoint of courseEndpoints) {
          try {
            const coursesRes = await axios.get(endpoint, {
              headers: { Authorization: `Bearer ${token}` }
            });
            
            if (coursesRes.data?.success) {
              let courses = [];
              
              if (Array.isArray(coursesRes.data.courses)) {
                courses = coursesRes.data.courses;
              } else if (Array.isArray(coursesRes.data.data?.courses)) {
                courses = coursesRes.data.data.courses;
              } else if (Array.isArray(coursesRes.data)) {
                courses = coursesRes.data;
              }

              const filteredCourses = courses.filter(course => {
                const courseName = (course.name || '').toLowerCase();
                const courseId = (course.courseId || course.course_id || '').toLowerCase();
                const courseCode = (course.code || '').toLowerCase();
                const department = (course.department || '').toLowerCase();
                
                return courseName.includes(searchTerm) || 
                       courseId.includes(searchTerm) || 
                       courseCode.includes(searchTerm) ||
                       department.includes(searchTerm);
              });

              filteredCourses.forEach(course => {
                results.push({
                  id: course.id,
                  type: 'course',
                  title: course.name,
                  subtitle: course.courseId || course.course_id || course.code || `ID: ${course.id}`,
                  department: course.department,
                  lecturer: course.lecturer,
                  credits: course.credits,
                  link: `/course/${course.id}`
                });
              });
              
              if (filteredCourses.length > 0) break;
            }
          } catch (err) {
            console.log(`Course search failed for ${endpoint}:`, err.message);
          }
        }
      } catch (err) {
        console.log('Courses search error:', err.message);
      }

      // Search in history (recent activities)
      try {
        const historyRes = await axios.get(`${API_URL}/course-history/search?q=${encodeURIComponent(searchTerm)}`, {
          headers: { Authorization: `Bearer ${token}` }
        }).catch(() => ({ data: { success: false } }));

        if (historyRes.data?.success) {
          const historyItems = historyRes.data.activities || [];
          historyItems.forEach(item => {
            results.push({
              id: item.id,
              type: 'history',
              title: item.description || `${item.action} - ${item.courseName || ''}`,
              subtitle: `Student: ${item.studentName || 'Unknown'}`,
              timestamp: item.created_at,
              link: item.link || '#'
            });
          });
        }
      } catch (err) {
        console.log('History search error:', err.message);
      }

      // Remove duplicates based on id and type
      const uniqueResults = results.filter((result, index, self) =>
        index === self.findIndex(r => r.id === result.id && r.type === result.type)
      );

      console.log('Total unique results found:', uniqueResults.length);
      setSearchResults(uniqueResults);
      
      if (uniqueResults.length === 0) {
        setSearchError(`No results found for "${searchQuery}"`);
      }
      
      // Log search activity to history
      try {
        await axios.post(`${API_URL}/course-history/activity`, {
          action: 'search',
          description: `Searched for "${searchQuery}"`,
          type: 'search'
        }, {
          headers: { Authorization: `Bearer ${token}` }
        });
      } catch (err) {
        console.log('Failed to log search activity');
      }
      
      // Don't add local activity - let history service handle it

    } catch (error) {
      console.error('Search error:', error);
      setSearchError('Error performing search. Please try again.');
      setSearchResults([]);
    } finally {
      setSearchLoading(false);
    }
  };

  // Handle search input change
  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    setSearchError('');
    if (!e.target.value.trim()) {
      setShowSearchResults(false);
      setSearchResults([]);
    }
  };

  // Navigate to result
  const handleResultClick = (link) => {
    setShowSearchResults(false);
    setSearchQuery('');
    navigate(link);
  };

  // Helper functions
  const getStatusColor = (status) => {
    const colors = {
      'active': 'status-active',
      'inactive': 'status-inactive',
      'on-leave': 'status-pending',
      'on_leave': 'status-pending',
      'graduated': 'status-graduated'
    };
    return colors[status] || 'status-default';
  };

 

  const getDefaultStatus = () => [
    { id: 1, name: 'Active', value: 240, color: 'status-active' },
    { id: 2, name: 'Inactive', value: 45, color: 'status-inactive' },
    { id: 3, name: 'On Leave', value: 30, color: 'status-pending' },
    { id: 4, name: 'Graduated', value: 125, color: 'status-graduated' }
  ];

  // Calculate total for percentages
  const calculateTotal = (items) => {
    return items.reduce((sum, item) => sum + item.value, 0);
  };

  // Calculate percentage for each item
  const calculatePercentages = (items) => {
    const total = calculateTotal(items);
    return items.map(item => ({
      ...item,
      percentage: total > 0 ? Math.round((item.value / total) * 100) : 0
    }));
  };

  // Get departments with percentages
  const departmentsWithPercentages = calculatePercentages(stats.departments);
  
  // Get status with percentages
  const statusWithPercentages = calculatePercentages(stats.status);

  // Quick actions data with links
  const quickActions = [
    {
      id: 1,
      icon: '👨‍🎓',
      title: 'Add Student',
      description: 'Register new student to the system',
      color: '#667eea',
      link: '/add-student'
    },
    {
      id: 2,
      icon: '📚',
      title: 'View Courses',
      description: 'Browse and manage all courses',
      color: '#10b981',
      link: '/courses'
    },
    
    {
      id: 4,
      icon: '📝',
      title: 'View Logs',
      description: 'Check system audit logs',
      color: '#ef4444',
      link: '/audit-logs'
    }
  ];

  // Get current date
  const getCurrentDate = () => {
    const now = new Date();
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    return now.toLocaleDateString('en-US', options);
  };

  // Format time display
  const formatTime = (timestamp) => {
    const now = new Date();
    const diffMs = now - new Date(timestamp);
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays === 1) return 'Yesterday';
    return `${diffDays} days ago`;
  };

  // Get icon for activity type
  const getActivityIcon = (type) => {
    switch(type) {
      case 'student': return '👨‍🎓';
      case 'course': return '📚';
      case 'payment': return '💰';
      case 'system': return '⚙️';
      case 'search': return '🔍';
      case 'enrollment': return '📝';
      case 'grade': return '📊';
      default: return '📌';
    }
  };

  if (loading) {
    return (
      <>
        <Header />
        <div className={styles['loading-container']}>
          <div className={styles['loading-spinner']}></div>
          <p>Loading dashboard...</p>
        </div>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header/>
      <div className={styles['dashboard-container']}>
        {/* Main Content */}
        <main className={styles['dashboard-main']}>
          {/* Welcome Section */}
          <section className={styles['welcome-section']}>
            <div className={styles['welcome-header']}>
              <h1>Dashboard</h1>
              <div className={styles['date-display']}>{getCurrentDate()}</div>
            </div>
            
            <p className={styles['welcome-message']}>
              Welcome back! Here's what's happening today.
            </p>
            
            {/* Search Bar with Results Dropdown */}
            <div className={styles['search-container']}>
              <form onSubmit={handleSearch} className={styles['search-form']}>
                <div className={styles['search-bar']}>
                  <input
                    type="text"
                    className={styles['search-input']}
                    placeholder="Search students, courses, activities..."
                    value={searchQuery}
                    onChange={handleSearchChange}
                    onFocus={() => searchQuery.trim() && setShowSearchResults(true)}
                  />
                  <button type="submit" className={styles['search-button']}>
                    {searchLoading ? '...' : '🔍'}
                  </button>
                </div>
              </form>

              {/* Search Results Dropdown */}
              {showSearchResults && (
                <div className={styles['search-results-dropdown']}>
                  {searchLoading ? (
                    <div className={styles['search-loading']}>
                      <div className={styles['search-spinner']}></div>
                      <p>Searching...</p>
                    </div>
                  ) : searchError ? (
                    <div className={styles['search-error']}>
                      <p>{searchError}</p>
                    </div>
                  ) : searchResults.length > 0 ? (
                    <div className={styles['search-results-list']}>
                      {searchResults.map((result, index) => (
                        <div
                          key={`${result.type}-${result.id}-${index}`}
                          className={styles['search-result-item']}
                          onClick={() => handleResultClick(result.link)}
                        >
                          <div className={styles['result-icon']}>
                            {result.type === 'student' ? '👨‍🎓' : 
                             result.type === 'course' ? '📚' : 
                             result.type === 'history' ? '📜' : '🔍'}
                          </div>
                          <div className={styles['result-info']}>
                            <div className={styles['result-title']}>{result.title}</div>
                            <div className={styles['result-subtitle']}>{result.subtitle}</div>
                            <div className={styles['result-meta']}>
                              {result.department && (
                                <span className={styles['result-department']}>{result.department}</span>
                              )}
                              {result.email && (
                                <span className={styles['result-email']}>{result.email}</span>
                              )}
                              {result.lecturer && (
                                <span className={styles['result-lecturer']}>👨‍🏫 {result.lecturer}</span>
                              )}
                              {result.credits && (
                                <span className={styles['result-credits']}>{result.credits} credits</span>
                              )}
                              {result.timestamp && (
                                <span className={styles['result-time']}>{formatTime(result.timestamp)}</span>
                              )}
                            </div>
                          </div>
                          <div className={styles['result-type-badge']}>
                            {result.type === 'student' ? 'Student' : 
                             result.type === 'course' ? 'Course' : 
                             result.type === 'history' ? 'Activity' : 'Search'}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className={styles['no-results']}>
                      <p>No results found for "{searchQuery}"</p>
                      <p className={styles['no-results-suggestion']}>
                        Try searching with different keywords
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Quick Actions */}
            <div className={styles['quick-actions']}>
              {quickActions.map((action) => (
                <Link
                  key={action.id}
                  to={action.link}
                  className={styles['action-card']}
                  style={{ background: action.color }}
                >
                  <span className={styles['action-icon']}>{action.icon}</span>
                  <h3>{action.title}</h3>
                  <p>{action.description}</p>
                </Link>
              ))}
            </div>
          </section>

          {/* Stats Grid */}
          <div className={styles['stats-grid']}>
            {/* Enrollment by Department */}
            <div className={styles['stat-card']}>
              <div className={styles['stat-header']}>
                <h3>Enrollment by Department</h3>
                <div className={styles['total-students']}>
                  Total: {calculateTotal(stats.departments)} students
                </div>
              </div>
              
              <div className={styles['bar-chart']}>
                {departmentsWithPercentages.map((dept) => (
                  <div key={dept.id} className={styles['bar-group']}>
                    <div className={styles['bar-label']}>
                      <span>{dept.name}</span>
                      <span className={styles['bar-value']}>{dept.percentage}%</span>
                    </div>
                    <div className={styles['bar-container']}>
                      <div 
                        className={`${styles['bar-fill']} ${styles[dept.color]}`}
                        style={{ width: `${dept.percentage}%` }}
                        title={`${dept.value} students (${dept.percentage}%)`}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Student Status Distribution */}
            <div className={styles['stat-card']}>
              <div className={styles['stat-header']}>
                <h3>Student Status Distribution</h3>
                <div className={styles['total-students']}>
                  Total: {calculateTotal(stats.status)}
                </div>
              </div>
              
              <div className={styles['bar-chart']}>
                {statusWithPercentages.map((statusItem) => (
                  <div key={statusItem.id} className={styles['bar-group']}>
                    <div className={styles['bar-label']}>
                      <span>{statusItem.name}</span>
                      <span className={styles['bar-value']}>{statusItem.percentage}%</span>
                    </div>
                    <div className={styles['bar-container']}>
                      <div 
                        className={`${styles['bar-fill']} ${styles[statusItem.color]}`}
                        style={{ width: `${statusItem.percentage}%` }}
                        title={`${statusItem.value} students (${statusItem.percentage}%)`}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Activity - UPDATED: Shows last 5 activities from history service */}
            <div className={styles['stat-card']}>
              <div className={styles['stat-header']}>
                <h3>Recent Activity</h3>
                <Link to="/audit-logs" className={styles['view-all-link']}>
                  View All
                </Link>
              </div>
              
              <ul className={styles['activity-feed']}>
                {stats.activities.length === 0 ? (
                  <div className={styles['no-activities']}>
                    <div className={styles['no-activities-icon']}>📝</div>
                    <p className={styles['no-activities-text']}>No recent activities</p>
                    <p className={styles['no-activities-subtext']}>
                      Activities will appear here as students enroll in courses
                    </p>
                  </div>
                ) : (
                  stats.activities.slice(0, 5).map((activity) => (
                    <li key={activity.id} className={styles['activity-item']}>
                      <Link to={activity.link} className={styles['activity-link']}>
                        <div className={`${styles['activity-icon']} ${styles[activity.type]}`}>
                          {getActivityIcon(activity.type)}
                        </div>
                        <div className={styles['activity-content']}>
                          <div className={styles['activity-title']}>{activity.title}</div>
                          <div className={styles['activity-time']}>{formatTime(activity.timestamp)}</div>
                          {activity.studentName && !activity.title.includes(activity.studentName) && (
                            <div className={styles['activity-subtitle']}>Student: {activity.studentName}</div>
                          )}
                          {activity.courseName && !activity.title.includes(activity.courseName) && (
                            <div className={styles['activity-subtitle']}>Course: {activity.courseName}</div>
                          )}
                        </div>
                      </Link>
                    </li>
                  ))
                )}
              </ul>
              
              {stats.activities.length > 5 && (
                <div className={styles['activity-footer']}>
                  <Link to="/audit-logs" className={styles['view-more-link']}>
                    View {stats.activities.length - 5} more activities
                  </Link>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
      <Footer/>
    </>
  );
};

export default Dashboard;
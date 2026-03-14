import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Header from '../components/header';
import Footer from '../components/footer';
import { FaSearch, FaFilter, FaPlus, FaTrash, FaUsers, FaClock, FaCalendarAlt, FaChalkboardTeacher } from 'react-icons/fa';
import styles from '../styles/courses.module.css';

const API_URL = 'http://localhost:5000/api';

const Courses = () => {
  const navigate = useNavigate();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedDepartment, setSelectedDepartment] = useState('all');
  const [searchBy, setSearchBy] = useState('name');
  const [categories, setCategories] = useState(['all']);
  const [departments, setDepartments] = useState(['all']);

  // Get token from storage
  const getToken = () => {
    return localStorage.getItem('token') || sessionStorage.getItem('token');
  };

  // Set axios default header
  useEffect(() => {
    const token = getToken();
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    }
  }, []);

  // Fetch courses from API
  useEffect(() => {
    fetchCourses();
  }, []);

  const fetchCourses = async () => {
    setLoading(true);
    try {
      const token = getToken();
      const response = await axios.get(`${API_URL}/courses`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      console.log('📥 API Response:', response.data);

      if (response.data.success) {
        setCourses(response.data.courses);
        
        // Extract unique categories and departments
        const uniqueCategories = ['all', ...new Set(response.data.courses.map(c => c.category))];
        const uniqueDepartments = ['all', ...new Set(response.data.courses.map(c => c.department))];
        setCategories(uniqueCategories);
        setDepartments(uniqueDepartments);
      }
    } catch (error) {
      console.error('Error fetching courses:', error);
      if (error.response?.status === 401) {
        // Token expired or invalid
        navigate('/login');
      } else {
        setError('Failed to fetch courses. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Filter courses based on search and filters
  const filteredCourses = courses.filter(course => {
    const categoryMatch = selectedCategory === 'all' || course.category === selectedCategory;
    const departmentMatch = selectedDepartment === 'all' || course.department === selectedDepartment;
    
    let searchMatch = false;
    if (searchTerm.trim() === '') {
      searchMatch = true;
    } else {
      const term = searchTerm.toLowerCase();
      switch(searchBy) {
        case 'courseId':
          searchMatch = course.courseId?.toLowerCase().includes(term);
          break;
        case 'lecturer':
          searchMatch = course.lecturer?.toLowerCase().includes(term);
          break;
        default:
          searchMatch = course.name.toLowerCase().includes(term);
      }
    }
    
    return categoryMatch && departmentMatch && searchMatch;
  });

  const handleDeleteCourse = async (courseId, e) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this course?')) return;

    try {
      const token = getToken();
      await axios.delete(`${API_URL}/courses/${courseId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // Refresh courses
      fetchCourses();
    } catch (error) {
      console.error('Error deleting course:', error);
      alert('Failed to delete course. You might not have permission.');
    }
  };

  const handleViewCourse = (courseId) => {
    navigate(`/course/${courseId}`);
  };

  const handleAddCourse = () => {
    navigate('/add-course');
  };

  const handleClearFilters = () => {
    setSearchTerm('');
    setSelectedCategory('all');
    setSelectedDepartment('all');
    setSearchBy('name');
  };

  if (loading) {
    return (
      <>
        <Header />
        <div className={styles['courses-page']}>
          <div className={styles['loading-container']}>
            <div className={styles['loading-spinner']}></div>
            <p>Loading courses...</p>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header />
      <div className={styles['courses-page']}>
        {error && (
          <div className={styles['error-message']}>
            {error}
          </div>
        )}

        {/* White wrapper only for header and filters section */}
        <div className={styles['content-wrapper']}>
          <div className={styles['courses-container']}>
            <div className={styles['courses-header']}>
              <h1 className={styles['courses-title']}>Course Management</h1>
              <button className={styles['btn-primary']} onClick={handleAddCourse}>
                <FaPlus /> Add New Course
              </button>
            </div>

            <div className={styles['filters-section']}>
              <div className={styles['filters-row']}>
                <div className={styles['filter-group']}>
                  <label className={styles['filter-label']}>Search by:</label>
                  <select 
                    value={searchBy} 
                    onChange={(e) => setSearchBy(e.target.value)}
                    className={styles['filter-select']}
                  >
                    <option value="name">Course Name</option>
                    <option value="courseId">Course ID</option>
                    <option value="lecturer">Lecturer</option>
                  </select>
                </div>
                
                <div className={`${styles['filter-group']} ${styles['search-group']}`}>
                  <label className={styles['filter-label']}>Search:</label>
                  <div className={styles['search-wrapper']}>
                    <FaSearch className={styles['search-icon']} />
                    <input
                      type="text"
                      placeholder={`Search by ${searchBy}...`}
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className={styles['search-input']}
                    />
                  </div>
                </div>
                
                <div className={styles['filter-group']}>
                  <label className={styles['filter-label']}>Category:</label>
                  <select 
                    value={selectedCategory} 
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className={styles['filter-select']}
                  >
                    {categories.map(cat => (
                      <option key={cat} value={cat}>
                        {cat === 'all' ? 'All Categories' : cat}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div className={styles['filter-group']}>
                  <label className={styles['filter-label']}>Department:</label>
                  <select 
                    value={selectedDepartment} 
                    onChange={(e) => setSelectedDepartment(e.target.value)}
                    className={styles['filter-select']}
                  >
                    {departments.map(dept => (
                      <option key={dept} value={dept}>
                        {dept === 'all' ? 'All Departments' : dept}
                      </option>
                    ))}
                  </select>
                </div>
                
                <button 
                  className={styles['btn-clear-filters']}
                  onClick={handleClearFilters}
                >
                  <FaFilter /> Clear Filters
                </button>
              </div>
              
              <div className={styles['results-count']}>
                {filteredCourses.length} courses found
              </div>
            </div>
          </div>
        </div>

        {/* Courses grid section */}
        <div className={styles['courses-container']} style={{ paddingTop: '0' }}>
          {filteredCourses.length > 0 ? (
            <div className={styles['courses-grid']}>
              {filteredCourses.map(course => (
                <div 
                  key={course.id} 
                  className={styles['course-card']}
                  onClick={() => handleViewCourse(course.id)}
                >
                  <div className={styles['course-card-header']}>
                    <span className={styles['course-id-badge']}>{course.courseId}</span>
                    <button 
                      className={styles['delete-course-btn']}
                      onClick={(e) => handleDeleteCourse(course.id, e)}
                    >
                      <FaTrash />
                    </button>
                  </div>
                  
                  <div className={styles['course-card-body']}>
                    <h3 className={styles['course-name']}>{course.name}</h3>
                    <p className={styles['course-department']}>{course.department}</p>
                    
                    <div className={styles['course-stats']}>
                      <div className={styles['stat-item']}>
                        <FaUsers className={styles['stat-icon']} />
                        <span>{course.participants || 0} Students</span>
                      </div>
                      <div className={styles['stat-item']}>
                        <FaClock className={styles['stat-icon']} />
                        <span>{course.courseTime || 'Time not set'}</span>
                      </div>
                      <div className={styles['stat-item']}>
                        <FaCalendarAlt className={styles['stat-icon']} />
                        <span>{course.courseDays || 'Days not set'}</span>
                      </div>
                    </div>
                    
                    <div className={styles['course-lecturer']}>
                      <FaChalkboardTeacher className={styles['lecturer-icon']} />
                      <span>{course.lecturer || 'TBA'}</span>
                    </div>
                  </div>
                  
                  <div className={styles['course-card-footer']}>
                    <span className={styles['course-credits']}>
                      {course.credits} {course.credits === 1 ? 'Credit' : 'Credits'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className={styles['empty-state']}>
              <div className={styles['empty-state-icon']}>📚</div>
              <h3 className={styles['empty-state-title']}>No courses found</h3>
              <p className={styles['empty-state-text']}>Try adjusting your filters or add a new course.</p>
              <button 
                className={styles['btn-primary']}
                onClick={handleAddCourse}
              >
                <FaPlus /> Add New Course
              </button>
            </div>
          )}
        </div>
      </div>
      <Footer />
    </>
  );
};

export default Courses;
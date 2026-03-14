// frontend/src/pages/Students.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Header from '../components/header';
import Footer from '../components/footer';
import StudentTable from '../components/StudentTable';
import { FaFileExport, FaPrint, FaPlus, FaSearch, FaFilter } from 'react-icons/fa';
import styles from '../styles/students.module.css';

const API_URL = 'http://localhost:5000/api';

const Students = () => {
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // State for search term
  const [searchTerm, setSearchTerm] = useState('');
  // State for current page (for pagination)
  const [currentPage, setCurrentPage] = useState(1);
  // State for filters
  const [selectedDepartment, setSelectedDepartment] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [searchBy, setSearchBy] = useState('name');
  // State for filter options
  const [departments, setDepartments] = useState(['all']);
  const [statusOptions] = useState(['all', 'active', 'inactive', 'on-leave', 'graduated']);
  
  const studentsPerPage = 10;

  // Get token from storage
  const getToken = () => {
    return localStorage.getItem('token') || sessionStorage.getItem('token');
  };

  // Fetch students from API
  useEffect(() => {
    fetchStudents();
  }, []);

  // Transform snake_case database fields to camelCase for frontend
  const transformStudentData = (student) => {
    // Log the raw student data to see what's coming from backend
    console.log('Raw student data:', student);
    
    return {
      id: student.id,
      studentId: student.student_id || student.studentId || '',
      firstName: student.first_name || student.firstName || '',
      lastName: student.last_name || student.lastName || '',
      name: student.name || `${student.first_name || student.firstName || ''} ${student.last_name || student.lastName || ''}`.trim(),
      email: student.email || '',
      phone: student.phone || '',
      dateOfBirth: student.date_of_birth || student.dateOfBirth,
      gender: student.gender || '',
      nationality: student.nationality || '',
      address: student.address || '',
      city: student.city || '',
      zipCode: student.zip_code || student.zipCode || '',
      faculty: student.faculty || '',
      department: student.department || '',
      semester: student.semester || '',
      // Fix: Get enrollment year from either enrollment_year or enrollmentYear
      enrollmentYear: student.enrollment_year || student.enrollmentYear || '',
      // Fix: Get GPA from previous_gpa, previousGPA, or gpa
      previousGPA: student.previous_gpa || student.previousGPA || student.gpa || '',
      status: student.status || 'active',
      courses_count: student.courses_count || 0,
      createdAt: student.created_at,
      updatedAt: student.updated_at
    };
  };

  const fetchStudents = async () => {
    setLoading(true);
    setError('');
    try {
      const token = getToken();
      if (!token) {
        setError('No authentication token found. Please login again.');
        setTimeout(() => navigate('/login'), 2000);
        return;
      }

      const response = await axios.get(`${API_URL}/students`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      console.log('API Response:', response.data);

      if (response.data.success) {
        // Extract students from response
        let studentsData = [];
        
        if (response.data.data && response.data.data.students) {
          studentsData = response.data.data.students;
        } else if (response.data.students) {
          studentsData = response.data.students;
        } else if (Array.isArray(response.data.data)) {
          studentsData = response.data.data;
        }
        
        console.log('Students data before transform:', studentsData);
        
        // Transform the data to camelCase
        const transformedStudents = studentsData.map(transformStudentData);
        console.log('Transformed students:', transformedStudents);
        
        setStudents(transformedStudents);
        
        // Extract unique departments for filter
        if (transformedStudents.length > 0) {
          const uniqueDepts = ['all', ...new Set(transformedStudents.map(s => s.department).filter(Boolean))];
          setDepartments(uniqueDepts);
        }
      } else {
        setError(response.data.message || 'Failed to fetch students');
      }
    } catch (error) {
      console.error('Error fetching students:', error);
      if (error.response?.status === 401) {
        setError('Session expired. Please login again.');
        setTimeout(() => navigate('/login'), 2000);
      } else {
        setError(error.response?.data?.message || 'Failed to fetch students. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Filter students based on search term and filters
  const filteredStudents = students.filter(student => {
    const departmentMatch = selectedDepartment === 'all' || student.department === selectedDepartment;
    const statusMatch = selectedStatus === 'all' || student.status === selectedStatus;
    
    let searchMatch = false;
    if (searchTerm.trim() === '') {
      searchMatch = true;
    } else {
      const term = searchTerm.toLowerCase();
      const fullName = `${student.firstName || ''} ${student.lastName || ''}`.toLowerCase();
      
      switch(searchBy) {
        case 'studentId':
          searchMatch = student.studentId?.toLowerCase().includes(term);
          break;
        case 'email':
          searchMatch = student.email?.toLowerCase().includes(term);
          break;
        default: // name
          searchMatch = fullName.includes(term) || 
                       student.firstName?.toLowerCase().includes(term) || 
                       student.lastName?.toLowerCase().includes(term);
      }
    }
    
    return departmentMatch && statusMatch && searchMatch;
  });

  // Calculate pagination
  const indexOfLastStudent = currentPage * studentsPerPage;
  const indexOfFirstStudent = indexOfLastStudent - studentsPerPage;
  const currentStudents = filteredStudents.slice(indexOfFirstStudent, indexOfLastStudent);
  const totalPages = Math.ceil(filteredStudents.length / studentsPerPage);

  // Handle navigation
  const handleAddStudent = () => navigate('/add-student');
  const handleEditStudent = (id) => navigate(`/edit-student/${id}`);
  const handleViewStudent = (id) => navigate(`/student/${id}`);

  // Delete student
  const handleDeleteStudent = async (id) => {
    if (!window.confirm('Are you sure you want to delete this student?')) return;

    try {
      const token = getToken();
      await axios.delete(`${API_URL}/students/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      alert('Student deleted successfully!');
      fetchStudents();
    } catch (error) {
      console.error('Error deleting student:', error);
      if (error.response?.status === 403) {
        alert('You do not have permission to delete students.');
      } else {
        alert(error.response?.data?.message || 'Failed to delete student. Please try again.');
      }
    }
  };

  // Export CSV function
  const handleExportCSV = () => {
    const headers = ['ID', 'First Name', 'Last Name', 'Email', 'Student ID', 'Faculty', 'Department', 'Semester', 'GPA', 'Status', 'Enrollment Year'];
    const csvRows = [];
    
    // Add headers
    csvRows.push(headers.join(','));
    
    // Add data rows
    students.forEach(student => {
      const row = [
        student.id,
        `"${student.firstName || ''}"`,
        `"${student.lastName || ''}"`,
        `"${student.email || ''}"`,
        `"${student.studentId || ''}"`,
        `"${student.faculty || ''}"`,
        `"${student.department || ''}"`,
        student.semester || '',
        student.previousGPA || '',
        student.status || '',
        student.enrollmentYear || ''
      ];
      csvRows.push(row.join(','));
    });
    
    const csvContent = csvRows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'students.csv';
    link.click();
    window.URL.revokeObjectURL(url);
  };

  // Print list function
  const handlePrintList = () => window.print();

  // Pagination handlers
  const handleNextPage = () => currentPage < totalPages && setCurrentPage(currentPage + 1);
  const handlePrevPage = () => currentPage > 1 && setCurrentPage(currentPage - 1);
  const handlePageClick = (pageNumber) => setCurrentPage(pageNumber);

  // Generate page numbers
  const pageNumbers = [];
  for (let i = 1; i <= totalPages; i++) pageNumbers.push(i);

  // Clear all filters
  const handleClearFilters = () => {
    setSearchTerm('');
    setSelectedDepartment('all');
    setSelectedStatus('all');
    setSearchBy('name');
    setCurrentPage(1);
  };

  if (loading && students.length === 0) {
    return (
      <>
        <Header />
        <div className={styles['students-page']}>
          <div className={styles['loading-container']}>
            <div className={styles['loading-spinner']}></div>
            <p>Loading students...</p>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header />
      <div className={styles['students-page']}>
        {error && (
          <div className={styles['error-message']}>
            {error}
          </div>
        )}

        <div className={styles['white-container']}>
          <div className={styles['header-section']}>
            <h1 className={styles['page-title']}>Student Management</h1>
          </div>

          <div className={styles['filters-section']}>
            <div className={styles['filters-header']}>
              <h2 className={styles['content-title']}>
                Student List 
                <span className={styles['student-count']}>
                  ({filteredStudents.length} students found)
                </span>
              </h2>
              <div className={styles['action-buttons']}>
                <button className={styles['btn-primary']} onClick={handleAddStudent}>
                  <FaPlus /> Add New Student
                </button>
                <button className={styles['btn-secondary']} onClick={handleExportCSV}>
                  <FaFileExport /> Export CSV
                </button>
                <button className={styles['btn-secondary']} onClick={handlePrintList}>
                  <FaPrint /> Print List
                </button>
              </div>
            </div>
            
            <div className={styles['filters-row']}>
              <div className={styles['filter-group']}>
                <label className={styles['filter-label']}>Search by:</label>
                <select value={searchBy} onChange={(e) => setSearchBy(e.target.value)} className={styles['filter-select']}>
                  <option value="name">Name</option>
                  <option value="studentId">Student ID</option>
                  <option value="email">Email</option>
                </select>
              </div>
              
              <div className={styles['filter-group']}>
                <label className={styles['filter-label']}>Search:</label>
                <div className={styles['search-with-icon']}>
                  <FaSearch className={styles['search-icon']} />
                  <input
                    type="text"
                    placeholder={`Search by ${searchBy}...`}
                    value={searchTerm}
                    onChange={(e) => {
                      setSearchTerm(e.target.value);
                      setCurrentPage(1);
                    }}
                    className={styles['search-input']}
                  />
                </div>
              </div>
              
              <div className={styles['filter-group']}>
                <label className={styles['filter-label']}>Department:</label>
                <select value={selectedDepartment} onChange={(e) => {
                    setSelectedDepartment(e.target.value);
                    setCurrentPage(1);
                  }} className={styles['filter-select']}>
                  {departments.map(dept => (
                    <option key={dept} value={dept}>
                      {dept === 'all' ? 'All Departments' : dept}
                    </option>
                  ))}
                </select>
              </div>
              
              <div className={styles['filter-group']}>
                <label className={styles['filter-label']}>Status:</label>
                <select value={selectedStatus} onChange={(e) => {
                    setSelectedStatus(e.target.value);
                    setCurrentPage(1);
                  }} className={styles['filter-select']}>
                  {statusOptions.map(status => (
                    <option key={status} value={status}>
                      {status === 'all' ? 'All Status' : status.charAt(0).toUpperCase() + status.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
              
              <button className={styles['btn-clear-filters']} onClick={handleClearFilters}>
                <FaFilter /> Clear Filters
              </button>
            </div>
          </div>
        </div>

        <div className={styles['students-table-container']}>
          {currentStudents.length > 0 ? (
            <StudentTable
              students={currentStudents}
              onView={handleViewStudent}
              onEdit={handleEditStudent}
              onDelete={handleDeleteStudent}
            />
          ) : (
            <div className={styles['empty-state']}>
              <div className={styles['empty-state-icon']}>📚</div>
              <h3 className={styles['empty-state-title']}>No students found</h3>
              <p className={styles['empty-state-text']}>Try adjusting your filters or add a new student.</p>
              <button className={styles['btn-primary']} onClick={handleAddStudent}>
                <FaPlus /> Add New Student
              </button>
            </div>
          )}
        </div>

        {filteredStudents.length > studentsPerPage && (
          <div className={styles['pagination']}>
            <button className={styles['btn-pagination']} onClick={handlePrevPage} disabled={currentPage === 1}>
              Previous
            </button>
            
            {pageNumbers.map(number => (
              <button
                key={number}
                className={`${styles['btn-pagination']} ${currentPage === number ? styles['active'] : ''}`}
                onClick={() => handlePageClick(number)}
              >
                {number}
              </button>
            ))}
            
            <button className={styles['btn-pagination']} onClick={handleNextPage} disabled={currentPage === totalPages}>
              Next
            </button>
          </div>
        )}
      </div>
      <Footer />
    </>
  );
};

export default Students;
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

async function setupAllDatabases() {
  console.log('=== Student Management System - Database Setup ===\n');
  
  // Connection config - change these if your MySQL credentials are different
  const config = {
    host: 'localhost',
    user: 'root',
    password: 'Kaveesha@11', // Change this to your MySQL password
    multipleStatements: true
  };

  let connection;

  try {
    // Connect to MySQL (without database selected)
    connection = await mysql.createConnection(config);
    console.log('✅ Connected to MySQL');

    // ==================== AUTH DATABASE ====================
    console.log('\n📁 Setting up Auth Database...');
    
    await connection.execute('DROP DATABASE IF EXISTS auth_db');
    await connection.execute('CREATE DATABASE auth_db');
    console.log('✅ Database auth_db created');
    
    await connection.changeUser({ database: 'auth_db' });
    
    // Create users table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS users (
        id INT PRIMARY KEY AUTO_INCREMENT,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        name VARCHAR(255) NOT NULL,
        role ENUM('admin', 'lecturer', 'staff') DEFAULT 'admin',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_email (email)
      )
    `);
    console.log('✅ Users table created');

    // Create activity_logs table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS activity_logs (
        id INT PRIMARY KEY AUTO_INCREMENT,
        user_id INT,
        action_type ENUM('student', 'course', 'payment', 'system', 'report', 'search') NOT NULL,
        description TEXT,
        link VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
        INDEX idx_user (user_id),
        INDEX idx_type (action_type),
        INDEX idx_created (created_at)
      )
    `);
    console.log('✅ Activity logs table created');

    // Insert admin user (password: admin123)
    const hashedPassword = await bcrypt.hash('admin123', 10);
    await connection.execute(
      'INSERT INTO users (email, password, name, role) VALUES (?, ?, ?, ?)',
      ['admin@kdu.lk', hashedPassword, 'Admin User', 'admin']
    );
    console.log('✅ Admin user created (admin@kdu.lk / admin123)');

    // ==================== STUDENT DATABASE ====================
    console.log('\n📁 Setting up Student Database...');
    
    await connection.execute('DROP DATABASE IF EXISTS student_db');
    await connection.execute('CREATE DATABASE student_db');
    console.log('✅ Database student_db created');
    
    await connection.changeUser({ database: 'student_db' });

    // Create students table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS students (
        id INT PRIMARY KEY AUTO_INCREMENT,
        student_id VARCHAR(50) UNIQUE NOT NULL,
        first_name VARCHAR(100) NOT NULL,
        last_name VARCHAR(100) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        phone VARCHAR(20),
        date_of_birth DATE,
        gender ENUM('male', 'female', 'other'),
        nationality VARCHAR(100),
        address TEXT,
        city VARCHAR(100),
        zip_code VARCHAR(20),
        faculty VARCHAR(255),
        department VARCHAR(255),
        semester INT,
        enrollment_year INT,
        previous_gpa DECIMAL(3,2),
        status ENUM('active', 'inactive', 'on-leave', 'graduated') DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_student_id (student_id),
        INDEX idx_email (email),
        INDEX idx_department (department),
        INDEX idx_status (status)
      )
    `);
    console.log('✅ Students table created');

    // Create student_courses table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS student_courses (
        id INT PRIMARY KEY AUTO_INCREMENT,
        student_id INT NOT NULL,
        course_id INT NOT NULL,
        course_code VARCHAR(50) NOT NULL,
        course_name VARCHAR(255) NOT NULL,
        credits INT,
        semester INT,
        enrollment_year YEAR,
        enrollment_date DATE,
        status ENUM('enrolled', 'completed', 'dropped') DEFAULT 'enrolled',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
        INDEX idx_student (student_id),
        INDEX idx_course (course_id),
        INDEX idx_status (status),
        UNIQUE KEY unique_enrollment (student_id, course_id, semester, enrollment_year)
      )
    `);
    console.log('✅ Student courses table created');

    // Insert sample students
    await connection.execute(`
      INSERT INTO students (student_id, first_name, last_name, email, phone, date_of_birth, gender, nationality, address, city, zip_code, faculty, department, semester, enrollment_year, previous_gpa, status) VALUES
      ('D/CS/23/001', 'John', 'Doe', 'john.doe@kdu.lk', '0771234567', '2000-05-15', 'male', 'Sri Lankan', '123 Main St', 'Colombo', '00100', 'Faculty of Computing', 'Computer Science', 3, 2023, 3.5, 'active'),
      ('D/CS/23/002', 'Jane', 'Smith', 'jane.smith@kdu.lk', '0772345678', '2001-08-22', 'female', 'Sri Lankan', '456 Park Ave', 'Kandy', '20000', 'Faculty of Computing', 'Computer Science', 3, 2023, 3.8, 'active'),
      ('D/MATH/23/001', 'Michael', 'Johnson', 'michael.j@kdu.lk', '0773456789', '2000-11-10', 'male', 'Sri Lankan', '789 Lake Rd', 'Galle', '80000', 'Faculty of Science', 'Mathematics', 3, 2023, 3.2, 'active')
    `);
    console.log('✅ Sample students inserted');

    // ==================== COURSE DATABASE ====================
    console.log('\n📁 Setting up Course Database...');
    
    await connection.execute('DROP DATABASE IF EXISTS course_db');
    await connection.execute('CREATE DATABASE course_db');
    console.log('✅ Database course_db created');
    
    await connection.changeUser({ database: 'course_db' });

    // Create courses table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS courses (
        id INT PRIMARY KEY AUTO_INCREMENT,
        course_id VARCHAR(50) UNIQUE NOT NULL,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        department VARCHAR(255) NOT NULL,
        category VARCHAR(100),
        lecturer VARCHAR(255),
        credits INT CHECK (credits BETWEEN 1 AND 6),
        course_days VARCHAR(100),
        course_time VARCHAR(100),
        venue VARCHAR(255),
        status ENUM('active', 'inactive', 'archived') DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_course_id (course_id),
        INDEX idx_department (department),
        INDEX idx_category (category)
      )
    `);
    console.log('✅ Courses table created');

    // Insert sample courses
    await connection.execute(`
      INSERT INTO courses (course_id, name, description, department, category, lecturer, credits, course_days, course_time, venue, status) VALUES
      ('CS101', 'Introduction to Computer Science', 'Fundamental concepts of programming and computer science', 'Computer Science', 'Programming', 'Dr. Sarah Johnson', 3, 'Mon, Wed', '10:00 AM - 11:30 AM', 'Room 101, CS Building', 'active'),
      ('CS201', 'Data Structures and Algorithms', 'Advanced data structures and algorithm analysis', 'Computer Science', 'Programming', 'Prof. Michael Chen', 4, 'Tue, Thu', '2:00 PM - 3:30 PM', 'Room 205, CS Building', 'active'),
      ('MATH101', 'Calculus I', 'Limits, derivatives, and integrals', 'Mathematics', 'Mathematics', 'Dr. Emily Williams', 3, 'Mon, Wed, Fri', '9:00 AM - 10:00 AM', 'Room 302, Science Building', 'active'),
      ('PHY101', 'Physics Fundamentals', 'Mechanics and thermodynamics', 'Physics', 'Science', 'Dr. Robert Brown', 4, 'Tue, Thu', '11:00 AM - 12:30 PM', 'Lab 101, Physics Building', 'active'),
      ('ENG101', 'Engineering Mathematics', 'Mathematical methods for engineers', 'Engineering', 'Engineering', 'Prof. David Lee', 3, 'Wed, Fri', '1:00 PM - 2:30 PM', 'Room 401, Engineering Building', 'active')
    `);
    console.log('✅ Sample courses inserted');

    // ==================== HISTORY DATABASE ====================
    console.log('\n📁 Setting up History Database...');
    
    await connection.execute('DROP DATABASE IF EXISTS history_db');
    await connection.execute('CREATE DATABASE history_db');
    console.log('✅ Database history_db created');
    
    await connection.changeUser({ database: 'history_db' });

    // Create course_history table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS course_history (
        id INT PRIMARY KEY AUTO_INCREMENT,
        student_id INT NOT NULL,
        student_name VARCHAR(255) NOT NULL,
        student_email VARCHAR(255),
        course_id INT NOT NULL,
        course_code VARCHAR(50) NOT NULL,
        course_name VARCHAR(255) NOT NULL,
        credits INT,
        semester INT,
        enrollment_year YEAR,
        enrollment_date DATE,
        status ENUM('enrolled', 'completed', 'dropped') DEFAULT 'enrolled',
        grade VARCHAR(5),
        score DECIMAL(5,2),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_student (student_id),
        INDEX idx_course (course_id),
        INDEX idx_status (status),
        INDEX idx_year (enrollment_year)
      )
    `);
    console.log('✅ Course history table created');

    // Create student_summary table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS student_summary (
        id INT PRIMARY KEY AUTO_INCREMENT,
        student_id INT UNIQUE NOT NULL,
        student_name VARCHAR(255) NOT NULL,
        student_email VARCHAR(255),
        total_courses INT DEFAULT 0,
        completed_courses INT DEFAULT 0,
        current_courses INT DEFAULT 0,
        dropped_courses INT DEFAULT 0,
        total_credits INT DEFAULT 0,
        completed_credits INT DEFAULT 0,
        current_credits INT DEFAULT 0,
        gpa DECIMAL(3,2),
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_student (student_id)
      )
    `);
    console.log('✅ Student summary table created');

    // Insert sample enrollments
    await connection.changeUser({ database: 'student_db' });
    const [students] = await connection.execute('SELECT id, first_name, last_name, email FROM students');
    
    await connection.changeUser({ database: 'course_db' });
    const [courses] = await connection.execute('SELECT id, course_id, name, credits FROM courses');
    
    await connection.changeUser({ database: 'history_db' });
    
    // Add enrollments for John Doe (student_id = 1)
    if (students.length > 0 && courses.length > 0) {
      await connection.execute(
        `INSERT INTO course_history (student_id, student_name, student_email, course_id, course_code, course_name, credits, semester, enrollment_year, enrollment_date, status) VALUES
        (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [students[0].id, `${students[0].first_name} ${students[0].last_name}`, students[0].email, 
         courses[0].id, courses[0].course_id, courses[0].name, courses[0].credits, 3, 2023, '2023-09-01', 'enrolled']
      );
      
      await connection.execute(
        `INSERT INTO course_history (student_id, student_name, student_email, course_id, course_code, course_name, credits, semester, enrollment_year, enrollment_date, status) VALUES
        (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [students[0].id, `${students[0].first_name} ${students[0].last_name}`, students[0].email, 
         courses[1].id, courses[1].course_id, courses[1].name, courses[1].credits, 3, 2023, '2023-09-01', 'enrolled']
      );
      
      // Add enrollments for Jane Smith (student_id = 2)
      await connection.execute(
        `INSERT INTO course_history (student_id, student_name, student_email, course_id, course_code, course_name, credits, semester, enrollment_year, enrollment_date, status) VALUES
        (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [students[1].id, `${students[1].first_name} ${students[1].last_name}`, students[1].email, 
         courses[0].id, courses[0].course_id, courses[0].name, courses[0].credits, 3, 2023, '2023-09-01', 'enrolled']
      );
      
      await connection.execute(
        `INSERT INTO course_history (student_id, student_name, student_email, course_id, course_code, course_name, credits, semester, enrollment_year, enrollment_date, status) VALUES
        (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [students[1].id, `${students[1].first_name} ${students[1].last_name}`, students[1].email, 
         courses[2].id, courses[2].course_id, courses[2].name, courses[2].credits, 3, 2023, '2023-09-01', 'enrolled']
      );
      
      console.log('✅ Sample enrollments inserted');
    }

    console.log('\n✅✅✅ ALL DATABASES SETUP COMPLETE! ✅✅✅');
    console.log('\n📊 Databases created:');
    console.log('  - auth_db (authentication)');
    console.log('  - student_db (student management)');
    console.log('  - course_db (course management)');
    console.log('  - history_db (course history)');
    
    console.log('\n👤 Default Admin User:');
    console.log('  Email: admin@kdu.lk');
    console.log('  Password: admin123');
    
    console.log('\n📚 Sample Data:');
    console.log('  - 3 sample students');
    console.log('  - 5 sample courses');
    console.log('  - 4 sample enrollments');

  } catch (error) {
    console.error('\n❌ Error during setup:', error);
  } finally {
    if (connection) {
      await connection.end();
    }
    process.exit();
  }
}

// Run the setup
setupAllDatabases();
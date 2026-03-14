const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

async function checkAuth() {
  console.log('=== AUTHENTICATION DEBUGGER ===\n');
  
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'Kaveesha@11', // Change to your MySQL password
    database: 'auth_db'
  });

  try {
    // Check if users table exists
    const [tables] = await connection.execute(
      "SHOW TABLES LIKE 'users'"
    );
    
    if (tables.length === 0) {
      console.log('❌ Users table does not exist!');
      console.log('Run the database setup script first.');
      return;
    }

    // Get all users
    const [users] = await connection.execute(
      'SELECT id, email, name, role, password FROM users'
    );

    console.log(`Found ${users.length} user(s) in database:\n`);

    for (const user of users) {
      console.log(`User: ${user.email}`);
      console.log(`  ID: ${user.id}`);
      console.log(`  Name: ${user.name}`);
      console.log(`  Role: ${user.role}`);
      console.log(`  Password Hash: ${user.password.substring(0, 30)}...`);
      
      // Test password verification
      const testPassword = 'admin123';
      const isValid = await bcrypt.compare(testPassword, user.password);
      console.log(`  Password 'admin123' matches: ${isValid ? '✅ YES' : '❌ NO'}`);
      console.log('');
    }

    // Check specifically for admin
    const [admin] = await connection.execute(
      'SELECT * FROM users WHERE email = ?',
      ['admin@kdu.lk']
    );

    if (admin.length > 0) {
      console.log('✅ Admin user found!');
      
      // Double-check password
      const isValid = await bcrypt.compare('admin123', admin[0].password);
      console.log(`Password verification for admin@kdu.lk: ${isValid ? '✅ CORRECT' : '❌ INCORRECT'}`);
      
      if (!isValid) {
        console.log('\n❌ Password mismatch! The stored password hash does not match "admin123"');
        console.log('You need to reset the admin password.');
      }
    } else {
      console.log('❌ Admin user not found!');
      console.log('You need to create the admin user.');
    }

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await connection.end();
  }
}

checkAuth();
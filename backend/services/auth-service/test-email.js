require('dotenv').config();
const nodemailer = require('nodemailer');

async function testEmail() {
  console.log('🔧 Testing Email Configuration...\n');
  console.log('EMAIL_USER:', process.env.EMAIL_USER);
  console.log('EMAIL_PASS:', process.env.EMAIL_PASS ? '✓ Set' : '✗ Not set');
  
  // Create transporter with proper TLS settings
  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false, // true for 465, false for other ports
    auth: {
      user: process.env.EMAIL_USER || 'kaveeshagamage2@gmail.com',
      pass: process.env.EMAIL_PASS || 'fyeshuwtnngtxjwx'
    },
    tls: {
      rejectUnauthorized: false, // THIS FIXES THE CERTIFICATE ERROR
      ciphers: 'SSLv3'
    },
    requireTLS: true,
    debug: true, // Enable debug logs
    logger: true // Log to console
  });

  try {
    console.log('\n🔌 Verifying connection...');
    console.log('   This may take a few seconds...\n');
    
    // Test connection
    await transporter.verify();
    console.log('✅ SMTP Connection verified successfully!\n');

    // Send test email
    const mailOptions = {
      from: `"KDU Test" <${process.env.EMAIL_USER}>`,
      to: 'vihanga2002silva@gmail.com', // Change to your test email
      subject: 'Test Email from KDU System',
      text: 'This is a test email to verify SMTP configuration.',
      html: `
        <h2 style="color: #667eea;">KDU Student Management System</h2>
        <p>This is a test email to confirm that email sending is working properly.</p>
        <p>If you receive this, the email configuration is correct!</p>
        <hr>
        <p style="color: #666;">Sent at: ${new Date().toLocaleString()}</p>
      `
    };

    console.log('📤 Sending test email to:', mailOptions.to);
    console.log('   Please wait...\n');

    const info = await transporter.sendMail(mailOptions);
    
    console.log('✅✅✅ EMAIL SENT SUCCESSFULLY! ✅✅✅');
    console.log('📧 Message ID:', info.messageId);
    console.log('📧 Response:', info.response);
    console.log('📧 Accepted:', info.accepted);
    console.log('📧 Rejected:', info.rejected);
    
    console.log('\n📬 Check the inbox of:', mailOptions.to);
    console.log('   (Don\'t forget to check spam folder)');

  } catch (error) {
    console.error('\n❌❌❌ ERROR ❌❌❌');
    console.error('   Code:', error.code);
    console.error('   Command:', error.command);
    console.error('   Response:', error.response);
    console.error('   Response Code:', error.responseCode);
    console.error('   Message:', error.message);
    
    if (error.code === 'EAUTH') {
      console.error('\n🔐 Authentication Error:');
      console.error('   - Check if EMAIL_USER and EMAIL_PASS are correct');
      console.error('   - Make sure App Password is used (not regular password)');
      console.error('   - Verify 2FA is enabled on your Google account');
    } else if (error.code === 'ESOCKET') {
      console.error('\n🔌 Socket Error:');
      console.error('   - Network/firewall might be blocking port 587');
      console.error('   - Try running the test with port 465 instead');
    }
  }
}

// Test with port 465 alternative
async function testEmailWithPort465() {
  console.log('\n🔄 Testing with port 465 (SSL)...\n');
  
  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true, // true for 465
    auth: {
      user: process.env.EMAIL_USER || 'kaveeshagamage2@gmail.com',
      pass: process.env.EMAIL_PASS || 'fyeshuwtnngtxjwx'
    },
    tls: {
      rejectUnauthorized: false
    },
    debug: true,
    logger: true
  });

  try {
    await transporter.verify();
    console.log('✅ Port 465 connection successful!');
  } catch (error) {
    console.error('❌ Port 465 failed:', error.message);
  }
}

// Run tests
async function runAllTests() {
  console.log('='.repeat(60));
  console.log('📧 GMAIL EMAIL TEST');
  console.log('='.repeat(60));
  
  await testEmail();
  
  console.log('\n' + '='.repeat(60));
  await testEmailWithPort465();
}

runAllTests();
const nodemailer = require('nodemailer');

// ==================== GMAIL TRANSPORTER (Fixed) ====================
const createGmailTransporter = () => {
  return nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465, // Use SSL port instead of TLS
    secure: true, // true for 465, false for other ports
    auth: {
      user: process.env.EMAIL_USER || 'kaveeshagamage2@gmail.com',
      pass: process.env.EMAIL_PASS || 'fyeshuwtnngtxjwx'
    },
    tls: {
      rejectUnauthorized: false, // This fixes the self-signed certificate issue
      ciphers: 'SSLv3'
    },
    connectionTimeout: 30000, // 30 seconds
    greetingTimeout: 30000,
    socketTimeout: 30000
  });
};

// ==================== ETHEREAL TRANSPORTER (Testing) ====================
const createEtherealTransporter = async () => {
  const testAccount = await nodemailer.createTestAccount();
  
  console.log('📧 Ethereal Test Account Created:');
  console.log(`   User: ${testAccount.user}`);
  console.log(`   Pass: ${testAccount.pass}`);
  
  return nodemailer.createTransport({
    host: 'smtp.ethereal.email',
    port: 587,
    secure: false,
    auth: {
      user: testAccount.user,
      pass: testAccount.pass
    }
  });
};

// ==================== EMAIL TEMPLATE ====================
const getEmailHTML = (resetLink, userName) => {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        body {
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          line-height: 1.6;
          color: #333;
          margin: 0;
          padding: 0;
        }
        .container {
          max-width: 600px;
          margin: 20px auto;
          padding: 20px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          border-radius: 10px;
        }
        .content {
          background: white;
          padding: 30px;
          border-radius: 8px;
          box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        .header {
          text-align: center;
          margin-bottom: 30px;
        }
        .logo {
          width: 60px;
          height: 60px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto 20px;
          color: white;
          font-size: 24px;
          font-weight: bold;
        }
        h1 {
          color: #333;
          margin-bottom: 10px;
        }
        .reset-button {
          display: inline-block;
          padding: 14px 30px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          text-decoration: none;
          border-radius: 8px;
          font-weight: 600;
          margin: 20px 0;
          font-size: 16px;
        }
        .reset-button:hover {
          transform: translateY(-2px);
          box-shadow: 0 5px 15px rgba(102, 126, 234, 0.4);
        }
        .link-text {
          word-break: break-all;
          background: #f5f5f5;
          padding: 12px;
          border-radius: 6px;
          font-family: monospace;
          font-size: 14px;
          margin: 15px 0;
        }
        .warning {
          background: #fff3cd;
          border: 1px solid #ffeeba;
          color: #856404;
          padding: 12px;
          border-radius: 6px;
          margin: 20px 0;
          font-size: 14px;
        }
        .footer {
          margin-top: 30px;
          padding-top: 20px;
          border-top: 1px solid #eee;
          text-align: center;
          color: #666;
          font-size: 13px;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="content">
          <div class="header">
            <div class="logo">KDU</div>
            <h1>Password Reset Request</h1>
          </div>

          <p>Hello ${userName || 'User'},</p>

          <p>We received a request to reset the password for your KDU Student Management System account. 
             Click the button below to set a new password:</p>

          <div style="text-align: center;">
            <a href="${resetLink}" class="reset-button">Reset Password</a>
          </div>

          <p>Or copy and paste this link into your browser:</p>
          <div class="link-text">${resetLink}</div>

          <div class="warning">
            ⚠️ This link will expire in <strong>1 hour</strong> for security reasons.
          </div>

          <p>If you didn't request a password reset, you can safely ignore this email. 
             Your account is still secure and no changes have been made.</p>

          <div class="footer">
            <p>This is an automated message, please do not reply to this email.</p>
            <p>&copy; ${new Date().getFullYear()} KDU Student Management System. All rights reserved.</p>
          </div>
        </div>
      </div>
    </body>
    </html>
  `;
};

// ==================== MAIN SEND EMAIL FUNCTION ====================
const sendResetEmail = async (toEmail, resetLink, userName = '', useEthereal = false) => {
  try {
    console.log('📧 Preparing to send email...');
    console.log(`   From: ${process.env.EMAIL_USER || 'kaveeshagamage2@gmail.com'}`);
    console.log(`   To: ${toEmail}`);
    
    let transporter;
    
    if (useEthereal || process.env.NODE_ENV === 'development') {
      console.log('   Using Ethereal transporter');
      transporter = await createEtherealTransporter();
    } else {
      console.log('   Using Gmail transporter (SSL)');
      transporter = createGmailTransporter();
    }

    // Verify connection configuration
    await transporter.verify();
    console.log('✅ SMTP Connection verified');

    const mailOptions = {
      from: `"KDU Student Management System" <${process.env.EMAIL_USER || 'kaveeshagamage2@gmail.com'}>`,
      to: toEmail,
      subject: 'Password Reset Request - KDU Student Management System',
      html: getEmailHTML(resetLink, userName)
    };

    console.log('📤 Sending mail...');
    const info = await transporter.sendMail(mailOptions);
    
    console.log('✅ Email sent successfully!');
    console.log('📧 Message ID:', info.messageId);
    
    if (useEthereal || process.env.NODE_ENV === 'development') {
      console.log('📧 Preview URL:', nodemailer.getTestMessageUrl(info));
    }
    
    return { success: true, messageId: info.messageId };
    
  } catch (error) {
    console.error('❌ Detailed error:');
    console.error('   Code:', error.code);
    console.error('   Command:', error.command);
    console.error('   Response:', error.response);
    console.error('   Message:', error.message);
    throw error;
  }
};

module.exports = { sendResetEmail };
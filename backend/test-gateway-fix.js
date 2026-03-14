const axios = require('axios');

async function testGatewayFix() {
  console.log('=== TESTING FIXED GATEWAY ===\n');
  
  // Test 1: Health check
  try {
    const health = await axios.get('http://localhost:5000/health');
    console.log('✅ Gateway health check:', health.data.status);
  } catch (error) {
    console.log('❌ Gateway not running');
    return;
  }

  // Test 2: Login through gateway
  console.log('\nTesting login through fixed gateway...');
  try {
    const loginResponse = await axios.post('http://localhost:5000/api/auth/login', {
      email: 'admin@kdu.lk',
      password: 'admin123'
    }, {
      headers: { 'Content-Type': 'application/json' }
    });

    console.log('✅ Login successful!');
    console.log('Status:', loginResponse.status);
    console.log('Success:', loginResponse.data.success);
    console.log('Token received:', !!loginResponse.data.token);
    
    if (loginResponse.data.token) {
      console.log('Token length:', loginResponse.data.token.length);
    }
  } catch (error) {
    console.log('❌ Login failed:');
    if (error.response) {
      console.log('Status:', error.response.status);
      console.log('Message:', error.response.data?.message || 'Unknown');
    } else {
      console.log('Error:', error.message);
    }
  }
}

testGatewayFix();
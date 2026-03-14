const net = require('net');

function checkPort(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    
    server.once('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        resolve(true); // Port is in use
      } else {
        resolve(false);
      }
    });
    
    server.once('listening', () => {
      server.close();
      resolve(false); // Port is free
    });
    
    server.listen(port);
  });
}

async function checkAllPorts() {
  console.log('=== CHECKING PORTS ===\n');
  
  const ports = [5000, 5001, 5002, 5003, 5004];
  
  for (const port of ports) {
    const inUse = await checkPort(port);
    console.log(`Port ${port}: ${inUse ? '✅ IN USE' : '❌ FREE'}`);
    
    if (port === 5000 && !inUse) {
      console.log('   ⚠️ API Gateway is NOT running!');
    }
    if (port === 5001 && !inUse) {
      console.log('   ⚠️ Auth Service is NOT running!');
    }
  }
}

checkAllPorts();
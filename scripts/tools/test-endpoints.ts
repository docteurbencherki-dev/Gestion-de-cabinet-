
import http from 'http';

const endpoints = [
  '/api/health',
  '/api/patients',
  '/api/appointments',
  '/api/treatments',
  '/api/settings',
  '/api/stats',
  '/api/patients/1/family',
  '/api/links/1'
];

async function testEndpoints() {
  for (const endpoint of endpoints) {
    await new Promise((resolve) => {
      http.get(`http://localhost:3000${endpoint}`, (res) => {
        let data = '';
        res.on('data', (chunk) => { data += chunk; });
        res.on('end', () => {
          console.log(`Endpoint: ${endpoint}`);
          console.log(`Status: ${res.statusCode}`);
          console.log(`Body partial: ${data.substring(0, 50)}...`);
          resolve(null);
        });
      }).on('error', (err) => {
        console.error(`Error on ${endpoint}:`, err.message);
        resolve(null);
      });
    });
  }
}

testEndpoints();

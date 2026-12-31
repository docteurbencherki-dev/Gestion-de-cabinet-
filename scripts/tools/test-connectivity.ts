
import http from 'http';

function testFetch() {
  console.log("Testing connection to http://localhost:3000/api/health ...");
  
  const req = http.request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/health',
    method: 'GET'
  }, (res) => {
    console.log(`STATUS: ${res.statusCode}`);
    res.setEncoding('utf8');
    res.on('data', (chunk) => {
      console.log(`BODY: ${chunk}`);
    });
  });

  req.on('error', (e) => {
    console.error(`problem with request: ${e.message}`);
  });

  req.end();
}

testFetch();

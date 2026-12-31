
import fetch from 'node-fetch';

async function test() {
  try {
    console.log('Testing /api/health...');
    const h = await fetch('http://localhost:3000/api/health');
    console.log('Health Status:', h.status);
    console.log('Health Body:', await h.text());

    console.log('\nTesting /api/patients...');
    const p = await fetch('http://localhost:3000/api/patients');
    console.log('Patients Status:', p.status);
    // Don't log full body if it's large, but let's see if it works
    const body = await p.text();
    console.log('Patients Body length:', body.length);
    console.log('Patients Body sample:', body.substring(0, 100));
  } catch (e) {
    console.error('Fetch failed:', e);
  }
}

test();

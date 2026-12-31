
async function testStats() {
  console.log("Testing /api/stats ...");
  const start = Date.now();
  try {
    const res = await fetch('http://localhost:3000/api/stats');
    const duration = Date.now() - start;
    console.log(`Status: ${res.status}`);
    console.log(`Duration: ${duration}ms`);
  } catch (e) {
    console.error("Error:", e.message);
  }
}
testStats();

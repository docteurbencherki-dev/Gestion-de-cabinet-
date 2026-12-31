
async function test() {
  const res = await fetch('http://localhost:3000/api/patients');
  console.log("Status:", res.status);
  const data = await res.json();
  console.log("Data length:", data.length);
  if (data.length > 0) console.log("First patient:", data[0].full_name);
}
test();

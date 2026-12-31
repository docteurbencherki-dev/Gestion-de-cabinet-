import fs from 'fs';

const files = fs.readdirSync('.');
files.filter(f => f.endsWith('.db')).forEach(f => {
  const stats = fs.statSync(f);
  console.log(`${f}: ${stats.size} bytes`);
});

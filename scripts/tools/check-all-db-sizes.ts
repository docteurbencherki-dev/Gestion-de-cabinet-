import fs from 'fs';
const files = fs.readdirSync('.');
files.filter(f => f.endsWith('.db') || f.includes('.db.') || f.endsWith('.sql') || f.endsWith('.json')).forEach(f => {
  try {
    const stats = fs.statSync(f);
    console.log(f, stats.size);
  } catch (e) {
    // skip directories or unreadable files
  }
});

import fs from 'fs';

const files = fs.readdirSync('.');
const dbFiles = files.filter(f => f.endsWith('.db') || f.includes('.db.malformed') || f.includes('.db.bak'));

dbFiles.forEach(f => {
    const stats = fs.statSync(f);
    console.log(`${f}: ${(stats.size / 1024 / 1024).toFixed(2)} MB`);
});

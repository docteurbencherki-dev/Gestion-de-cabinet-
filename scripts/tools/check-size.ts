import fs from 'fs';
const stats = fs.statSync('./alyakeen_clinic.db');
console.log('File size:', stats.size);

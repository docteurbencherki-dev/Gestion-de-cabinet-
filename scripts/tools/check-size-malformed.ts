import fs from 'fs';
const stats = fs.statSync('./alyakeen_clinic.db.malformed');
console.log('Malformed File size:', stats.size);

import fs from 'fs';
const stats = fs.statSync('./alyakeen_clinic_repaired.db');
console.log('Repaired File size:', stats.size);
const stats2 = fs.statSync('./alyakeen_clinic.db');
console.log('Original File size:', stats2.size);


import fs from 'fs';
const files = [
  'alyakeen_clinic.db',
  'alyakeen_clinic.db.malformed',
  'alyakeen_clinic_repaired.db'
];
files.forEach(f => {
  if (fs.existsSync(f)) {
    const s = fs.statSync(f);
    console.log(`${f}: ${s.size} bytes`);
  } else {
    console.log(`${f}: missing`);
  }
});

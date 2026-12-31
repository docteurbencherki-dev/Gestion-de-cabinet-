
import Database from 'better-sqlite3';
const db = new Database('./alyakeen_clinic.db');
try {
  const patients = db.prepare("SELECT * FROM patients").all() as any[];
  console.log(`Checking ${patients.length} patients...`);
  patients.forEach(p => {
    try {
      if (p.medical_alerts) JSON.parse(p.medical_alerts);
      if (p.general_health) JSON.parse(p.general_health);
    } catch (e) {
      console.error(`Malformed JSON in patient ID ${p.id}:`, e.message);
      console.error(`Medical alerts info:`, p.medical_alerts);
    }
  });
  console.log("Check complete.");
} catch (e) {
  console.error("Query failed:", e.message);
}
db.close();

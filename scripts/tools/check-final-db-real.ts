
import Database from 'better-sqlite3';
const db = new Database('./alyakeen_clinic_final.db');
try {
  const count = db.prepare("SELECT COUNT(*) as c FROM patients").get();
  console.log("Patient count in FINAL:", count);
  const samples = db.prepare("SELECT * FROM patients LIMIT 1").all();
  console.log("Sample patient in FINAL:", JSON.stringify(samples, null, 2));
} catch (e) {
  console.error("Error:", e.message);
}
db.close();

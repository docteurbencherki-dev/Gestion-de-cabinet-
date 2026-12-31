
import Database from 'better-sqlite3';
const db = new Database('./alyakeen_clinic_repaired.db');
const count = db.prepare("SELECT COUNT(*) as c FROM patients").get();
console.log("Patient count:", count);
const samples = db.prepare("SELECT * FROM patients LIMIT 1").all();
console.log("Sample patient:", JSON.stringify(samples, null, 2));
db.close();

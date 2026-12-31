
import Database from 'better-sqlite3';
const db = new Database('./alyakeen_clinic_repaired.db');
const relationships = db.prepare("SELECT * FROM family_relationships WHERE patient_id = ?").all(1);
console.log("Relationships for patient 1:", relationships);
db.close();

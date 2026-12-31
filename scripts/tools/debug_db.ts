import Database from "better-sqlite3";
import path from "path";

const dbPath = path.join(process.cwd(), "alyakeen_clinic_final.db");
try {
  const db = new Database(dbPath);
  console.log("Integrity checking...");
  const result = db.pragma("integrity_check");
  console.log("Integrity Result:", result);
  
  const patients = db.prepare("SELECT count(*) as count FROM patients").get();
  console.log("Patient count:", patients);
  
  db.close();
} catch (e) {
  console.error("DB check failed:", e);
}


import Database from 'better-sqlite3';
const db = new Database('./alyakeen_clinic.db');
try {
  console.log("Analyzing database...");
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all() as any[];
  console.log("Tables:", tables.map(t => t.name).join(", "));
  
  console.log("Integrity check...");
  const integrity = db.prepare("PRAGMA integrity_check").get();
  console.log("Integrity test result:", integrity);
  
  console.log("Vacuuming...");
  db.prepare("VACUUM").run();
  console.log("Vacuum complete.");
} catch (e) {
  console.error("Database maintenance failed:", e.message);
} finally {
  db.close();
}

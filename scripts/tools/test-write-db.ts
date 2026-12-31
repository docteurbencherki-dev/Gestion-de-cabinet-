import Database from "better-sqlite3";
import path from "path";

const dbPath = path.join(process.cwd(), "alyakeen_clinic_repaired.db");
console.log("Testing DB at:", dbPath);

try {
  const db = new Database(dbPath);
  console.log("DB opened.");
  
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    )
  `);
  console.log("Table check passed.");
  
  const stmt = db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)");
  stmt.run("test_key", "test_value");
  console.log("Write passed.");
  
  const val = db.prepare("SELECT value FROM settings WHERE key = ?").get("test_key");
  console.log("Read value:", val);
  
  db.close();
  console.log("Done.");
} catch (e) {
  console.error("DB Error:", e);
}

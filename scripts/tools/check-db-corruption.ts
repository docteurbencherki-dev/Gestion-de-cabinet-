
import Database from 'better-sqlite3';
import fs from 'fs';

const DB_PATH = './alyakeen_clinic.db.malformed';

function check() {
  console.log(`Checking ${DB_PATH}...`);
  if (!fs.existsSync(DB_PATH)) {
    console.log("Database file does not exist.");
    return;
  }
  
  const stats = fs.statSync(DB_PATH);
  console.log(`File size: ${stats.size} bytes`);

  let db;
  try {
    db = new Database(DB_PATH);
    const result = db.prepare("PRAGMA integrity_check").get();
    console.log("Integrity Check Result:", result);
    
    // Try to count rows in main tables
    try {
      const pCount = db.prepare("SELECT count(*) as c FROM patients").get();
      console.log("Patients count:", pCount.c);
    } catch (e) {
      console.error("Failed to query patients:", e.message);
    }
  } catch (e) {
    console.error("Failed to open database:", e.message);
  } finally {
    if (db) db.close();
  }
}

check();

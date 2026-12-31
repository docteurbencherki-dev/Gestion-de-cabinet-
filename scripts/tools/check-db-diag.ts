import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

async function check() {
  const dbPath = path.join(process.cwd(), "alyakeen_clinic_repaired.db");
  const originalDbPath = path.join(process.cwd(), "alyakeen_clinic.db");
  
  console.log("Checking repaired DB at:", dbPath);
  if (fs.existsSync(dbPath)) {
    try {
      const db = new Database(dbPath);
      console.log("SUCCESS: Opened repaired DB");
      const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
      console.log("Tables:", tables.map(t => (t as any).name).join(", "));
      db.close();
    } catch (e) {
      console.error("FAILURE: Could not open repaired DB:", e);
    }
  } else {
    console.log("Repaired DB does not exist.");
  }

  console.log("Checking original DB at:", originalDbPath);
  if (fs.existsSync(originalDbPath)) {
    try {
      const db = new Database(originalDbPath);
      console.log("SUCCESS: Opened original DB");
      const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
      console.log("Tables:", tables.map(t => (t as any).name).join(", "));
      db.close();
    } catch (e) {
      console.error("FAILURE: Could not open original DB:", e);
    }
  } else {
    console.log("Original DB does not exist.");
  }
}

check();

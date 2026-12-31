
import Database from 'better-sqlite3';
import fs from 'fs';

const DB_PATH = './alyakeen_clinic.db';

if (fs.existsSync(DB_PATH)) {
  const db = new Database(DB_PATH);
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
  console.log("Database recreated with tables:", tables.map((t: any) => t.name).join(", "));
  db.close();
} else {
  console.log("Database file still missing. Waiting for server to initialize...");
}

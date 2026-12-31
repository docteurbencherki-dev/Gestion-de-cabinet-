
import Database from 'better-sqlite3';
const DB_PATH = './alyakeen_clinic.db';
try {
  const db = new Database(DB_PATH, { readonly: true });
  console.log("Opened readonly.");
  // Try some recovery pragmas
  db.pragma('writable_schema = ON');
  console.log("Set writable_schema.");
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
  console.log("Tables:", tables);
} catch (e) {
  console.error("Recovery attempt failed:", e.message);
}

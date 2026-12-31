import Database from 'better-sqlite3';

const f = 'alyakeen_clinic_final.db.malformed.1780430045983';
try {
  const db = new Database(f, { readonly: true });
  console.log("Successfully opened database.");
  const tables = db.prepare("SELECT name, sql FROM sqlite_master WHERE type='table'").all();
  console.log("Tables structure:");
  console.log(tables);
  db.close();
} catch (e: any) {
  console.error("Failed to open or read database schema:", e.message);
}

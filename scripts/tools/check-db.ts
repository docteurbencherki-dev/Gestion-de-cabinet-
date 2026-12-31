import Database from 'better-sqlite3';
try {
  const db = new Database('./alyakeen_clinic.db');
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
  console.log('Tables in alyakeen_clinic.db:', tables.map((t: any) => t.name));
  db.close();
} catch (err) {
  console.error('Database check failed:', err);
}

import Database from 'better-sqlite3';
try {
  const db = new Database('./alyakeen_clinic.db');
  const settings = db.prepare("SELECT * FROM settings").all();
  console.log('Settings:', settings);
  db.close();
} catch (err) {
  console.error('Database check failed:', err);
}

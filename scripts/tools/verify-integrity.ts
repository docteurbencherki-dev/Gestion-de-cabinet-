import Database from 'better-sqlite3';
import path from 'path';

const DB_PATH = path.join(process.cwd(), 'alyakeen_clinic_final.db');

try {
  const db = new Database(DB_PATH);
  const result = db.pragma('integrity_check');
  console.log('Integrity check result:', result);
  db.close();
} catch (err: any) {
  console.error('Failed to check integrity:', err.message);
}

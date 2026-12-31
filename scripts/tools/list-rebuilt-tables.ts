import Database from 'better-sqlite3';
import path from 'path';

const DB_PATH = path.join(process.cwd(), 'alyakeen_clinic_rebuilt.db');

try {
  const db = new Database(DB_PATH);
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
  console.log('Tables:', tables);
  db.close();
} catch (err: any) {
  console.error('Failed to list tables:', err.message);
}

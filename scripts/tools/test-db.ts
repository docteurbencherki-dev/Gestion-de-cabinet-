import Database from 'better-sqlite3';
import path from 'path';

try {
    const dbPath = path.join(process.cwd(), 'alyakeen_clinic.db');
    console.log('Testing DB at:', dbPath);
    const db = new Database(dbPath);
    db.exec('CREATE TABLE IF NOT EXISTS test (id INTEGER PRIMARY KEY)');
    console.log('DB Test Successful');
    db.close();
} catch (e) {
    console.error('DB Test Failed:', e);
    process.exit(1);
}

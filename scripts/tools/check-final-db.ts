import Database from 'better-sqlite3';

async function checkFinalDb() {
  try {
    const db = new Database('./alyakeen_clinic_final.db');
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
    console.log('Tables in alyakeen_clinic_final.db:', tables.map((t: any) => t.name));
    
    if (tables.some((t: any) => t.name === 'patients')) {
        const count = db.prepare("SELECT COUNT(*) as count FROM patients").get() as any;
        console.log('Patient count:', count.count);
    }
    
    db.close();
  } catch (err) {
    console.error('Database check failed:', err);
  }
}

checkFinalDb();

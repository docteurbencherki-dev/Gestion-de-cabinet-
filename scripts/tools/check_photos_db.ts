
import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.join(process.cwd(), 'alyakeen_clinic_final.db');
const db = new Database(dbPath);

try {
    const tableInfo = db.pragma('table_info(patient_photos)');
    console.log('Table Info:', tableInfo);

    const nullPatientIds = db.prepare('SELECT COUNT(*) as count FROM patient_photos WHERE patient_id IS NULL').get();
    console.log('Null patient_id count:', nullPatientIds);

    const firstFew = db.prepare('SELECT * FROM patient_photos LIMIT 5').all();
    console.log('Sample data:', firstFew);
} catch (e) {
    console.error('Error:', e);
} finally {
    db.close();
}

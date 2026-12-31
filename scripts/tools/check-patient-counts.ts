import Database from 'better-sqlite3';
import fs from 'fs';

const files = fs.readdirSync('.');
const dbFiles = files.filter(f => f.endsWith('.db') || f.includes('.db.malformed') || f.includes('.db.bak'));

dbFiles.forEach(f => {
    try {
        const db = new Database(f);
        const count = db.prepare('SELECT count(*) as count FROM patients').get() as any;
        console.log(`${f}: ${count.count} patients`);
        db.close();
    } catch (e) {
        console.log(`${f}: Error - ${e.message}`);
    }
});

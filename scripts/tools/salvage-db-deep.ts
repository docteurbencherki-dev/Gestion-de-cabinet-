import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

const DB_PATH = path.join(process.cwd(), 'alyakeen_clinic_final.db');
const SALVAGE_PATH = path.join(process.cwd(), 'alyakeen_clinic_salvage_deep.db');

const tables = [
  'settings',
  'patients',
  'appointments',
  'family_relationships',
  'calls_queue',
  'daily_log',
  'nurse_tasks',
  'nurses',
  'nurse_attendance',
  'treatments'
];

async function deepSalvage() {
  console.log(`Starting DEEP salvage of ${DB_PATH}...`);
  if (fs.existsSync(SALVAGE_PATH)) fs.unlinkSync(SALVAGE_PATH);

  const sourceDb = new Database(DB_PATH, { readonly: true, timeout: 5000 });
  const targetDb = new Database(SALVAGE_PATH);

  // Schema creation
  targetDb.exec(`
    CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT);
    CREATE TABLE patients (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        full_name TEXT NOT NULL,
        age INTEGER,
        gender TEXT,
        reason TEXT,
        phone TEXT,
        sent INTEGER DEFAULT 0,
        status TEXT,
        appointment_time TEXT,
        appointment_date TEXT,
        arrival_time TEXT,
        check_in_time TEXT,
        called_at TEXT,
        is_anesthetized INTEGER DEFAULT 0,
        medical_alerts TEXT,
        current_medication TEXT,
        information TEXT,
        registration_date TEXT,
        nurse_note TEXT,
        address TEXT,
        general_health TEXT,
        wallet_balance INTEGER DEFAULT 0,
        appointment_status TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
     CREATE TABLE appointments (id INTEGER PRIMARY KEY AUTOINCREMENT, patient_id INTEGER, date TEXT, time TEXT, status TEXT);
    CREATE TABLE family_relationships (id INTEGER PRIMARY KEY AUTOINCREMENT, patient_id INTEGER, relative_id INTEGER, relation TEXT);
    CREATE TABLE calls_queue (id INTEGER PRIMARY KEY AUTOINCREMENT, patient_id INTEGER, called_at DATETIME DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE daily_log (id INTEGER PRIMARY KEY AUTOINCREMENT, event TEXT, timestamp DATETIME DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE nurse_tasks (id INTEGER PRIMARY KEY AUTOINCREMENT, task TEXT, status TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP, is_acknowledged INTEGER DEFAULT 0);
    CREATE TABLE nurses (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT);
    CREATE TABLE nurse_attendance (id INTEGER PRIMARY KEY AUTOINCREMENT, nurse_id INTEGER, date TEXT, status TEXT);
    CREATE TABLE treatments (id INTEGER PRIMARY KEY AUTOINCREMENT, patient_id INTEGER, description TEXT, date TEXT);
  `);

  for (const table of tables) {
    console.log(`Attempting to salvage table: ${table} row-by-row...`);
    let count = 0;
    
    // We don't know the count, so we iterate until error or no rows
    for (let i = 0; i < 1000; i++) {
        try {
            const row = sourceDb.prepare(`SELECT * FROM ${table} LIMIT 1 OFFSET ${i}`).get();
            if (!row) break;
            
            const columns = Object.keys(row as object);
            const placeholders = columns.map(() => '?').join(',');
            const stmt = targetDb.prepare(`INSERT OR IGNORE INTO ${table} (${columns.join(',')}) VALUES (${placeholders})`);
            stmt.run(Object.values(row as object));
            count++;
        } catch (err: any) {
            console.error(`  Error at row ${i} in ${table}: ${err.message}`);
            // Continue to next row even if this one failed
        }
    }
    console.log(`  Salvaged ${count} rows from ${table}`);
  }

  sourceDb.close();
  targetDb.close();
  console.log("Deep salvage finished.");
}

deepSalvage();

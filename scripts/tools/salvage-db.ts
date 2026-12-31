import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

const DB_PATH = path.join(process.cwd(), 'alyakeen_clinic_final.db');
const SALVAGE_PATH = path.join(process.cwd(), 'alyakeen_clinic_salvage.db');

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

async function salvage() {
  console.log(`Starting salvage of ${DB_PATH}...`);
  
  if (fs.existsSync(SALVAGE_PATH)) fs.unlinkSync(SALVAGE_PATH);

  const sourceDb = new Database(DB_PATH, { readonly: true, timeout: 5000 });
  const targetDb = new Database(SALVAGE_PATH);

  // Initialize schema in target (from server.ts logic roughly)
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
    console.log(`Attempting to salvage table: ${table}...`);
    try {
      // We try to get columns first to see if it even works
      const rows = sourceDb.prepare(`SELECT * FROM ${table}`).all();
      console.log(`  Successfully read ${rows.length} rows from ${table}`);
      
      if (rows.length > 0) {
        const columns = Object.keys(rows[0] as object);
        const placeholders = columns.map(() => '?').join(',');
        const stmt = targetDb.prepare(`INSERT INTO ${table} (${columns.join(',')}) VALUES (${placeholders})`);
        
        targetDb.transaction((data) => {
          for (const row of data) {
            try {
              stmt.run(Object.values(row as object));
            } catch (e) {
              console.error(`    Skipping bad row in ${table}`);
            }
          }
        })(rows);
      }
    } catch (err: any) {
      console.error(`  Failed to salvage ${table}: ${err.message}`);
      
      // Try salvage row by row if possible? 
      // Hard without knowing the corruption point, but we can try small chunks if it's a large table
    }
  }

  sourceDb.close();
  targetDb.close();
  console.log("Salvage finished.");
}

salvage();

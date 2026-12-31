import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

const finalDbPath = path.join(process.cwd(), 'alyakeen_clinic_final.db');
const jsonPath = path.join(process.cwd(), 'extracted_clinical_data.json');

async function restore() {
  console.log("Starting data restoration...");
  
  if (!fs.existsSync(finalDbPath)) {
    console.error("Active DB file not found! Please run the server once or make sure it is initialized.");
    process.exit(1);
  }
  
  if (!fs.existsSync(jsonPath)) {
    console.error("JSON data file not found!");
    process.exit(1);
  }

  const db = new Database(finalDbPath);
  const data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));

  // Let's clear any transient values in standard tables first if we want a fresh import
  console.log("Cleaning active tables for a perfect restore...");
  db.prepare("DELETE FROM patients").run();
  db.prepare("DELETE FROM daily_log").run();

  // 1. Insert Patients
  if (data.patients && Array.isArray(data.patients)) {
    console.log(`Found ${data.patients.length} patients to insert.`);
    
    // We prepare a statement that includes the recovered fields. 
    // Others will be set to default/null.
    const insertPatient = db.prepare(`
      INSERT INTO patients (
        full_name, created_at, status, appointment_time, check_in_time, arrival_time, medical_alerts
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    db.transaction(() => {
      for (const p of data.patients) {
        insertPatient.run(
          p.full_name,
          p.created_at || new Date().toISOString(),
          p.status || 'manwaiting',
          p.appointment_time || '',
          p.check_in_time || '',
          p.arrival_time || '',
          p.medical_alerts || '[]'
        );
        console.log(`- Inserted patient: ${p.full_name}`);
      }
    })();
  }

  // 2. Insert Daily Logs
  if (data.daily_logs && Array.isArray(data.daily_logs)) {
    console.log(`Found ${data.daily_logs.length} daily logs to insert.`);
    
    const insertLog = db.prepare(`
      INSERT INTO daily_log (
        patient_name, action, details, created_at
      ) VALUES (?, ?, ?, ?)
    `);

    db.transaction(() => {
      for (const log of data.daily_logs) {
        insertLog.run(
          log.patient_name || '',
          log.action || '',
          log.details || '',
          log.created_at || new Date().toISOString()
        );
        console.log(`- Inserted daily log event: ${log.action} for ${log.patient_name}`);
      }
    })();
  }

  console.log("Database restoration complete!");
  
  // Verify final count
  const count = db.prepare("SELECT COUNT(*) as c FROM patients").get() as any;
  console.log(`Verification: Patients count in active DB is now ${count.c}`);
  
  db.close();
}

restore();

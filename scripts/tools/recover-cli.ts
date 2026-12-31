import { execSync } from 'child_process';
import fs from 'fs';

const malformedDB = 'alyakeen_clinic_final.db.malformed.1780430045983';
const outputSql = 'recovered_raw.sql';
const outputDb = 'alyakeen_clinic_rebuilt_from_recover.db';

console.log(`Checking if ${malformedDB} exists...`);
if (!fs.existsSync(malformedDB)) {
  console.error(`File ${malformedDB} not found!`);
  process.exit(1);
}

console.log(`File size: ${fs.statSync(malformedDB).size} bytes`);

// 1. Try sqlite3 recovery `.recover` command
try {
  console.log("Attempting 'sqlite3 .recover'...");
  if (fs.existsSync(outputSql)) fs.unlinkSync(outputSql);
  execSync(`sqlite3 ${malformedDB} ".recover" > ${outputSql}`);
  console.log(`Success! Recovered SQL size: ${fs.statSync(outputSql).size} bytes`);
} catch (e: any) {
  console.error("sqlite3 .recover failed:", e.message);
  
  // 2. Try sqlite3 `.dump` command if `.recover` is not supported
  try {
    console.log("Attempting fallback 'sqlite3 .dump'...");
    if (fs.existsSync(outputSql)) fs.unlinkSync(outputSql);
    execSync(`sqlite3 ${malformedDB} ".dump" > ${outputSql}`);
    console.log(`Success fallback! Dumped SQL size: ${fs.statSync(outputSql).size} bytes`);
  } catch (e2: any) {
    console.error("sqlite3 .dump fallback failed:", e2.message);
  }
}

// 3. Try rebuilding the database from recovered SQL if outputSql has content
if (fs.existsSync(outputSql) && fs.statSync(outputSql).size > 0) {
  console.log(`Attempting to reconstruct database to ${outputDb}...`);
  if (fs.existsSync(outputDb)) fs.unlinkSync(outputDb);
  try {
    execSync(`sqlite3 ${outputDb} < ${outputSql}`);
    console.log("Reconstructed database created successfully.");
    const size = fs.statSync(outputDb).size;
    console.log(`Reconstructed DB size: ${size} bytes`);
    
    // Test if we can open it and query
    const Database = require('better-sqlite3');
    const db = new Database(outputDb);
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
    console.log("Reconstructed Tables:", tables);
    
    try {
      const patientCount = db.prepare("SELECT COUNT(*) as count FROM patients").get().count;
      console.log(`Confirmed: ${patientCount} patients found in reconstructed DB!`);
    } catch (eP: any) {
      console.error("Error querying patients in reconstructed DB:", eP.message);
    }
    
    try {
      const treatmentsCount = db.prepare("SELECT COUNT(*) as count FROM treatments").get().count;
      console.log(`Confirmed: ${treatmentsCount} treatments found in reconstructed DB!`);
    } catch (eT: any) {
      console.error("Error querying treatments in reconstructed DB:", eT.message);
    }
    
    db.close();
  } catch (rebuildErr: any) {
    console.error("Failed to reconstruct database from SQL:", rebuildErr.message);
  }
} else {
  console.log("No recovered SQL text available for reconstruction.");
}

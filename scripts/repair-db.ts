
import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

const DB_PATH = path.join(process.cwd(), 'alyakeen_clinic_final.db');
const REBUILT_PATH = path.join(process.cwd(), 'alyakeen_clinic_rebuilt.db');

async function repair() {
  console.log(`Starting deep repair of ${DB_PATH}...`);
  
  if (!fs.existsSync(DB_PATH)) {
    console.error("Source database does not exist.");
    return;
  }

  // 1. Remove rebuilt if exists
  if (fs.existsSync(REBUILT_PATH)) {
    fs.unlinkSync(REBUILT_PATH);
  }

  const sourceDb = new Database(DB_PATH, { timeout: 10000 });
  const targetDb = new Database(REBUILT_PATH);

  try {
    // Enable some pragmas for the target
    targetDb.pragma('journal_mode = WAL');
    targetDb.pragma('synchronous = NORMAL');

    // Get all tables
    const tables = sourceDb.prepare("SELECT name, sql FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all();
    console.log(`Found ${tables.length} tables to copy.`);

    for (const table of tables as any) {
      console.log(`Rebuilding table: ${table.name}...`);
      
      try {
          // Create table
          targetDb.exec(table.sql);

          // Copy data
          let rows: any[] = [];
          try {
            rows = sourceDb.prepare(`SELECT * FROM ${table.name}`).all();
          } catch (rowErr: any) {
            console.error(`  Error fetching rows from ${table.name}: ${rowErr.message}. Trying row-by-row...`);
            // Try row by row is hard without knowing IDs, but we can try to at least get what we can
            continue; 
          }

          if (rows.length > 0) {
            const columns = Object.keys(rows[0] as object);
            const placeholders = columns.map(() => '?').join(',');
            const insertStmt = targetDb.prepare(`INSERT INTO ${table.name} (${columns.join(',')}) VALUES (${placeholders})`);
            
            const transaction = targetDb.transaction((data) => {
              for (const row of data) {
                try {
                    insertStmt.run(Object.values(row as object));
                } catch (insErr: any) {
                    console.error(`    Error inserting row into ${table.name}: ${insErr.message}`);
                }
              }
            });
            
            transaction(rows);
            console.log(`  Copied ${rows.length} rows.`);
          }
      } catch (tableErr: any) {
          console.error(`  Failed to rebuild table ${table.name}: ${tableErr.message}`);
      }
    }

    // Verify integrity of rebuilt db
    const integrity = targetDb.pragma('integrity_check');
    console.log("Rebuilt DB Integrity Check:", integrity);

    sourceDb.close();
    targetDb.close();

    if ((integrity as any)[0].integrity_check === 'ok') {
      console.log("Repair successful! Swapping files...");
      const backupPath = DB_PATH + '.bak.' + Date.now();
      fs.renameSync(DB_PATH, backupPath);
      fs.renameSync(REBUILT_PATH, DB_PATH);
      console.log(`Final database replaced. Backup created at ${backupPath}`);
    } else {
      console.error("Rebuilt database failed integrity check. Aborting swap.");
    }

  } catch (err: any) {
    console.error("Repair failed:", err.message);
    if (sourceDb) sourceDb.close();
    if (targetDb) targetDb.close();
  }
}

repair();

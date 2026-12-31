
import Database from "better-sqlite3";
import path from "path";

const dbPath = path.join(process.cwd(), "alyakeen_clinic_final.db");
const db = new Database(dbPath);

try {
  console.log("Checking table: family_relationships");
  const tableInfo = db.prepare("PRAGMA table_info(family_relationships)").all();
  console.log("Table info:", JSON.stringify(tableInfo, null, 2));
  
  if (tableInfo.length === 0) {
    console.log("Error: Table family_relationships does NOT exist!");
  } else {
    const count = db.prepare("SELECT count(*) as count FROM family_relationships").get();
    console.log("Total relationships:", (count as any).count);
    
    if ((count as any).count > 0) {
      const sample = db.prepare("SELECT * FROM family_relationships LIMIT 5").all();
      console.log("Sample relationships:", JSON.stringify(sample, null, 2));
    }
  }
} catch (e: any) {
  console.error("Error checking table:", e.message);
} finally {
  db.close();
}

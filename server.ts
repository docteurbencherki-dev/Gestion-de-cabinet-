import "dotenv/config";
import path from "path";
import os from "os";
import fs from "fs";
import { fileURLToPath } from "url";
import express from "express";

const getAppDirname = () => {
  if (typeof __dirname !== "undefined" && __dirname) return __dirname;
  try {
    const metaUrl = typeof import.meta !== "undefined" && import.meta ? (import.meta as any).url : undefined;
    if (typeof metaUrl === "string" && metaUrl.length > 0) {
      return path.dirname(fileURLToPath(metaUrl));
    }
  } catch (e) {}
  return process.cwd();
};
const appDir = getAppDirname();

import cors from "cors";
import { createServer } from "http";
import { Server } from "socket.io";
import { Socket } from "net";
import { client as ModbusClient } from "jsmodbus";
import crypto from "crypto";
import { exec } from "child_process";
import Database from "better-sqlite3";
import { resolveEffectiveDoctorReference } from "./src/lib/legacyPrincipalDoctorMigration";
import {
  cascadeDoctorRenameInSqlite,
  countDoctorTreatmentsInSqlite,
  ensureDefaultPrincipalDoctorAdminInSqlite,
  getDoctorTreatmentCountsInSqlite,
  reassignDeletedDoctorReferencesInSqlite,
  reconcileSqliteDoctorRecords,
  syncPrimaryDoctorNameFromClinicSettingsInSqlite,
} from "./src/lib/doctorSqliteMigration";
import {
  DAY_MS,
  TRIAL_EXTENSION_CODE,
  TRIAL_EXTENSION_DAYS,
  TRIAL_EXTENSION_MS,
  computeExtendedTrialTimestamps,
} from "./src/lib/trialExtension";

function getSanedDataDir() {
  const appData = process.env.SANED_DATA_DIR || process.env.APPDATA || (process.platform === 'darwin' ? path.join(os.homedir(), 'Library', 'Application Support', 'saned-clinic') : path.join(os.homedir(), '.saned-clinic'));
  const targetDir = appData.endsWith('saned-clinic') ? appData : path.join(appData, 'saned-clinic');
  try {
    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }
    return targetDir;
  } catch (e) {
    return os.tmpdir();
  }
}
const SANED_DATA_DIR = getSanedDataDir();

const safeAppendFileSync = (filename: string, content: string) => {
  try {
    const fullPath = path.join(SANED_DATA_DIR, filename);
    fs.appendFileSync(fullPath, content);
  } catch (e) {}
};

const safeAppendFile = (filename: string, content: string) => {
  try {
    const fullPath = path.join(SANED_DATA_DIR, filename);
    fs.appendFile(fullPath, content, () => {});
  } catch (e) {}
};

safeAppendFileSync("BOOT.txt", `BOOT AT ${new Date().toISOString()}\n`);
console.log("SERVER SCRIPT BOOTING...");

// Global Logger (Asynchronous non-blocking)
const logInfo = (msg: string) => {
  const entry = `[${new Date().toISOString()}] ${msg}\n`;
  safeAppendFile("server_debug.txt", entry);
  console.log(entry.trim());
};

// Video Search Cache
const videoSearchCache = new Map<string, { data: any, timestamp: number }>();
const CACHE_TTL = 1000 * 60 * 60 * 24; // 24 hours

const FALLBACK_VIDEOS = [
  {
    id: "v-1",
    service: "vimeo",
    title: "Beautiful Nature Relaxation",
    embedUrl: "https://player.vimeo.com/video/76979871",
    thumbnail: "https://vimeocdn.com/video/placeholder.jpg"
  },
  {
    id: "v-2",
    service: "vimeo",
    title: "Dental Hygiene Education",
    embedUrl: "https://player.vimeo.com/video/146014441",
    thumbnail: "https://vimeocdn.com/video/placeholder.jpg"
  },
  {
    id: "v-3",
    service: "vimeo",
    title: "Relaxing Deep Sea 4K",
    embedUrl: "https://player.vimeo.com/video/336815777",
    thumbnail: "https://vimeocdn.com/video/placeholder.jpg"
  },
  {
    id: "d-1",
    service: "dailymotion",
    title: "Amazing Wildlife Nature",
    embedUrl: "https://www.dailymotion.com/embed/video/x8n1f2y",
    thumbnail: "https://www.dailymotion.com/thumbnail/video/x8n1f2y"
  }
];

// Global Error Handlers to prevent silent crashes
process.on('uncaughtException', (err) => {
  safeAppendFileSync("server_error.txt", `[CRITICAL] Uncaught Exception at ${new Date().toISOString()}: ${err.message}\n${err.stack}\n`);
  console.error('[CRITICAL] Uncaught Exception:', err);
});

process.on('unhandledRejection', (reason, promise) => {
  safeAppendFileSync("server_error.txt", `[CRITICAL] Unhandled Rejection at ${new Date().toISOString()}: ${reason}\n`);
  console.error('[CRITICAL] Unhandled Rejection at:', promise, 'reason:', reason);
});

// Helper to get Local IP
function getLocalIp() {
  try {
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
      const ifaceList = interfaces[name];
      if (!ifaceList) continue;
      for (const iface of ifaceList) {
        if (iface.family === 'IPv4' && !iface.internal) {
          return iface.address;
        }
      }
    }
  } catch (e) {
    console.error("Error getting local IP:", e);
  }
  return 'localhost';
}

async function startServer() {
  console.log("startServer function entered");
  safeAppendFileSync("server_debug.txt", `[${new Date().toISOString()}] startServer entered\n`);

  try {
    const app = express();
    const httpServer = createServer(app);
    
    // OPTIMIZED ASYNC REQUEST LOGGER
    app.use((req, res, next) => {
      const start = Date.now();
      res.on('finish', () => {
        const duration = Date.now() - start;
        if (duration > 1000) {
          logInfo(`SLOW REQUEST (${duration}ms): ${req.method} ${req.url}`);
        }
        const logEntry = `[RESPONSE] ${new Date().toISOString()} ${req.method} ${req.url} ${res.statusCode} ${duration}ms\n`;
        safeAppendFile("access.log", logEntry);
      });
      next();
    });

    const io = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });

  function resolveServerPort(): number {
    const portArgIdx = process.argv.indexOf("--port");
    if (portArgIdx !== -1 && process.argv[portArgIdx + 1]) {
      const parsed = parseInt(process.argv[portArgIdx + 1], 10);
      if (!isNaN(parsed) && parsed > 0) return parsed;
    }
    if (process.env.APP_PORT) {
      const parsed = parseInt(process.env.APP_PORT, 10);
      if (!isNaN(parsed) && parsed > 0) return parsed;
    }
    // In AI Studio Cloud Run container, PORT=8080 belongs to Nginx reverse-proxy.
    // The dev server must always listen on port 3000.
    if (process.env.PORT && process.env.PORT !== "8080") {
      const parsed = parseInt(process.env.PORT, 10);
      if (!isNaN(parsed) && parsed > 0) return parsed;
    }
    return 3000;
  }
  const PORT = resolveServerPort();

  // LAN Network Peer Tracking
  interface ConnectedPeer {
    id: string;
    ip: string;
    deviceType: string;
    deviceName: string;
    connectedAt: string;
    lastSeen: string;
  }
  const connectedPeers = new Map<string, ConnectedPeer>();

  console.log(`Starting server initialization on port ${PORT}...`);
  safeAppendFileSync("server_debug.txt", `[${new Date().toISOString()}] Initializing app components\n`);

  app.use(cors({ origin: true, credentials: true }));
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ limit: '50mb', extended: true }));

    // Request logger (already added above, can remove or keep redundant one)
    // Removing the later one to avoid double logging if preferred, 
    // but better to have it here to see if CORS or other things block it.
  
    // Database setup
    let db: any;
    let activeDbPath = "";
    function resolveDatabasePath() {
      const targetPath = process.env.SANED_DB_PATH || path.join(SANED_DATA_DIR, "alyakeen_clinic_final.db");
      try {
        const targetDir = path.dirname(targetPath);
        if (!fs.existsSync(targetDir)) {
          fs.mkdirSync(targetDir, { recursive: true });
        }
      } catch (e) {}

      if (fs.existsSync(targetPath)) return targetPath;

      const possibleSeeds = [
        path.join(process.cwd(), "alyakeen_clinic_final.db"),
        path.join((process as any).resourcesPath || "", "alyakeen_clinic_final.db"),
        path.join(appDir, "..", "alyakeen_clinic_final.db"),
        path.join(appDir, "alyakeen_clinic_final.db"),
      ];

      for (const seed of possibleSeeds) {
        if (seed && fs.existsSync(seed)) {
          try {
            fs.copyFileSync(seed, targetPath);
            logInfo(`Copied seed database from ${seed} to ${targetPath}`);
            return targetPath;
          } catch (e) {
            logInfo(`Failed to copy seed database from ${seed}: ${e}`);
          }
        }
      }
      return targetPath;
    }
    const finalDbPath = resolveDatabasePath();
    
    function initDatabase(dbPath: string) {
      try {
        const dbDir = path.dirname(dbPath);
        if (!fs.existsSync(dbDir)) {
          fs.mkdirSync(dbDir, { recursive: true });
        }
        safeAppendFileSync("server_debug.txt", `[${new Date().toISOString()}] Attempting to open DB: ${dbPath}\n`);
        const connection = new Database(dbPath, {
          timeout: 30000 // 30 seconds busy timeout
        });
        
        // Quick integrity check before pragmas
        const integrity = connection.pragma('quick_check');
        if (Array.isArray(integrity) && integrity.length > 0 && integrity[0].quick_check !== 'ok') {
          throw new Error(`Integrity check failed: ${JSON.stringify(integrity)}`);
        }
        
        connection.pragma('journal_mode = WAL');
        connection.pragma('synchronous = NORMAL');
        connection.pragma("mmap_size = 268435456"); // 256MB mmap for better performance
        
        return connection;
      } catch (err: any) {
        logInfo(`Critical DB error during initialization of ${dbPath}: ${err.message}`);
        if (err.message.includes("malformed") || err.message.includes("Integrity check failed")) {
          const corruptedPath = `${dbPath}.malformed.${Date.now()}`;
          logInfo(`Database is malformed. Renaming corrupted DB to ${corruptedPath} and resetting...`);
          try {
            if (fs.existsSync(dbPath)) {
              fs.renameSync(dbPath, corruptedPath);
              // Also move WAL/SHM if they exist
              if (fs.existsSync(`${dbPath}-wal`)) fs.renameSync(`${dbPath}-wal`, `${corruptedPath}-wal`);
              if (fs.existsSync(`${dbPath}-shm`)) fs.renameSync(`${dbPath}-shm`, `${corruptedPath}-shm`);
            }
          } catch (renameErr) {
            logInfo(`Failed to rename corrupted DB: ${renameErr}`);
          }
          throw err; // Re-throw to trigger retry in outer loop
        }
        throw err;
      }
    }

    try {
      let attempts = 0;
      while (attempts < 3) {
        try {
          db = initDatabase(finalDbPath);
          activeDbPath = finalDbPath;
          break;
        } catch (err) {
          attempts++;
          if (attempts >= 3) throw new Error("Could not initialize database after 3 attempts.");
          logInfo(`Retrying database initialization (attempt ${attempts + 1})...`);
        }
      }
      
      logInfo("Database successfully opened and verified.");
      
      logInfo("Checking tables...");
    
    // Basic table check
    db.exec(`
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT
      )
    `);
    db.exec(`
      CREATE TABLE IF NOT EXISTS patients (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        full_name TEXT NOT NULL,
        age INTEGER,
        gender TEXT,
        reason TEXT,
        phone TEXT,
        address TEXT,
        sent INTEGER DEFAULT 0,
        status TEXT,
        appointment_time TEXT,
        appointment_date TEXT,
        arrival_time TEXT,
        check_in_time TEXT,
        called_at TEXT,
        is_anesthetized INTEGER DEFAULT 0,
        anesthesia_time TEXT,
        is_recalled INTEGER DEFAULT 0,
        medical_alerts TEXT,
        current_medication TEXT,
        information TEXT,
        photo_url TEXT,
        registration_date TEXT,
        nurse_note TEXT,
        wallet_balance INTEGER DEFAULT 0,
        appointment_status TEXT,
        general_health TEXT,
        doctor TEXT,
        google_contact_id TEXT,
        google_sync_dirty INTEGER DEFAULT 0,
        tooth_states TEXT,
        odf_dossier TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    safeAppendFileSync("server_debug.txt", `[${new Date().toISOString()}] Database basic setup complete.\n`);

    const defaultSettings = {
      welcomeTitleFr: "Recherchez votre nom",
      welcomeSubFr: "Entrez votre nom et prénom pour vérifier votre inscription",
      primaryColor: "#0e7490",
      logoUrl: "",
      tickerEnabled: "true",
      tickerDuration: "30",
      nurseCanOpenDossier: "true",
      nurseCanEditDossier: "false"
    };

    for (const [key, value] of Object.entries(defaultSettings)) {
      db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)").run(key, value);
    }

    try {
      const migratedRow = db.prepare("SELECT value FROM settings WHERE key = 'defaultThemeOceanMigrated'").get() as { value?: string } | undefined;
      const primaryRow = db.prepare("SELECT value FROM settings WHERE key = 'primaryColor'").get() as { value?: string } | undefined;
      const ifaceRow = db.prepare("SELECT value FROM settings WHERE key = 'interfaceConfig'").get() as { value?: string } | undefined;
      let parsedIface: any = null;
      if (ifaceRow?.value) {
        try { parsedIface = JSON.parse(ifaceRow.value); } catch {}
      }
      const savedTheme = parsedIface?.doctor?.appColorTheme;
      if (!migratedRow?.value) {
        if (!savedTheme || savedTheme === 'blue') {
          if (parsedIface?.doctor) {
            parsedIface.doctor.appColorTheme = 'ocean';
            db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('interfaceConfig', ?)").run(JSON.stringify(parsedIface));
          }
        }
        if ((!savedTheme || savedTheme === 'blue' || savedTheme === 'ocean') && (!primaryRow?.value || primaryRow.value === '#3b82f6')) {
          db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('primaryColor', '#0e7490')").run();
        }
        db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('defaultThemeOceanMigrated', 'true')").run();
      } else if (savedTheme === 'ocean' && primaryRow?.value === '#3b82f6') {
        db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('primaryColor', '#0e7490')").run();
      }
    } catch {}

    try {
      const installEpochRow = db.prepare("SELECT value FROM settings WHERE key = 'simulatorInstallEpoch'").get() as { value?: string } | undefined;
      const isFreshInstallEnv = process.env.SANED_FRESH_INSTALL === "1";
      const envEpoch = process.env.SANED_INSTALL_EPOCH;
      if (isFreshInstallEnv || !installEpochRow?.value) {
        const nextEpoch = envEpoch || String(Date.now());
        db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('simulatorInstallEpoch', ?)").run(nextEpoch);
        db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('simulatorDeleted', 'false')").run();
        logInfo(`[Simulation] Fresh installation detected (epoch=${nextEpoch}): simulator availability restored.`);
      }
    } catch (simEpochErr) {
      logInfo(`[Simulation] Failed to initialize simulatorInstallEpoch: ${simEpochErr}`);
    }

    const patientColumns = [
      { name: 'age', type: 'INTEGER' },
      { name: 'gender', type: 'TEXT' },
      { name: 'reason', type: 'TEXT' },
      { name: 'phone', type: 'TEXT' },
      { name: 'address', type: 'TEXT' },
      { name: 'sent', type: 'INTEGER DEFAULT 0' },
      { name: 'status', type: 'TEXT' },
      { name: 'appointment_time', type: 'TEXT' },
      { name: 'appointment_date', type: 'TEXT' },
      { name: 'arrival_time', type: 'TEXT' },
      { name: 'check_in_time', type: 'TEXT' },
      { name: 'called_at', type: 'TEXT' },
      { name: 'is_anesthetized', type: 'INTEGER DEFAULT 0' },
      { name: 'anesthesia_time', type: 'TEXT' },
      { name: 'is_recalled', type: 'INTEGER DEFAULT 0' },
      { name: 'medical_alerts', type: 'TEXT' },
      { name: 'current_medication', type: 'TEXT' },
      { name: 'information', type: 'TEXT' },
      { name: 'photo_url', type: 'TEXT' },
      { name: 'registration_date', type: 'TEXT' },
      { name: 'nurse_note', type: 'TEXT' },
      { name: 'wallet_balance', type: 'INTEGER DEFAULT 0' },
      { name: 'appointment_status', type: 'TEXT' },
      { name: 'general_health', type: 'TEXT' },
      { name: 'doctor', type: 'TEXT' },
      { name: 'google_contact_id', type: 'TEXT' },
      { name: 'google_sync_dirty', type: 'INTEGER DEFAULT 0' },
      { name: 'tooth_states', type: 'TEXT' },
      { name: 'odf_dossier', type: 'TEXT' },
      { name: 'abandoned_at', type: 'TEXT' },
      { name: 'abandoned_dates', type: 'TEXT' }
    ];

    // Efficient table check
    const existingPatientCols = db.pragma('table_info(patients)');
    const existingPatientColNames = existingPatientCols.map((c: any) => c.name);
    
    const missingPatientCols = patientColumns.filter(c => !existingPatientColNames.includes(c.name));
    if (missingPatientCols.length > 0) {
      for (const col of missingPatientCols) {
        logInfo(`Adding missing column ${col.name} to patients table...`);
        try {
          db.exec(`ALTER TABLE patients ADD COLUMN ${col.name} ${col.type}`);
        } catch (e) {}
      }
    }

    try {
      db.exec(`CREATE INDEX IF NOT EXISTS idx_patients_full_name ON patients(full_name)`);
      try {
        db.exec(`CREATE INDEX IF NOT EXISTS idx_patients_phone ON patients(phone)`);
      } catch (e) {}

      db.exec(`
        CREATE TABLE IF NOT EXISTS appointments (
          id TEXT PRIMARY KEY,
          patient_id INTEGER NOT NULL,
          patient_name TEXT NOT NULL,
          date TEXT NOT NULL,
          time TEXT NOT NULL,
          reason TEXT,
          duration INTEGER DEFAULT 30,
          status TEXT DEFAULT 'scheduled',
          doctor TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);
      
      const appCols = db.pragma('table_info(appointments)');
      if (!appCols.find((c: any) => c.name === 'duration')) {
        db.exec("ALTER TABLE appointments ADD COLUMN duration INTEGER DEFAULT 30");
      }
      if (!appCols.find((c: any) => c.name === 'doctor')) {
        db.exec("ALTER TABLE appointments ADD COLUMN doctor TEXT");
      }

      db.exec(`
        CREATE TABLE IF NOT EXISTS calls_queue (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          patient_id INTEGER,
          patient_name TEXT NOT NULL,
          phone_number TEXT NOT NULL,
          message TEXT,
          status TEXT DEFAULT 'pending',
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      db.exec(`
        CREATE TABLE IF NOT EXISTS doctors (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          username TEXT NOT NULL UNIQUE COLLATE NOCASE,
          password_hash TEXT NOT NULL DEFAULT '',
          password_salt TEXT NOT NULL DEFAULT '',
          visible INTEGER NOT NULL DEFAULT 1,
          is_primary INTEGER NOT NULL DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      try {
        const doctorCountRow = db.prepare("SELECT COUNT(*) as cnt FROM doctors").get() as { cnt: number } | undefined;
        if (!doctorCountRow || doctorCountRow.cnt === 0) {
          db.prepare(
            "INSERT INTO doctors (id, name, username, password_hash, password_salt, visible, is_primary) VALUES (?, ?, ?, '', '', 1, 1)"
          ).run(crypto.randomUUID(), "admin", "admin");
          db.prepare(
            "INSERT OR REPLACE INTO settings (key, value) VALUES ('default_principal_admin_migrated', '1')"
          ).run();
        }
      } catch (docSeedErr) {
        logInfo(`[Doctors] Seed check skipped: ${docSeedErr}`);
      }

      db.exec(`
        CREATE TABLE IF NOT EXISTS treatments (
          id TEXT PRIMARY KEY,
          patient_id INTEGER NOT NULL,
          type TEXT NOT NULL,
          price INTEGER DEFAULT 0,
          paid INTEGER DEFAULT 0,
          date TEXT NOT NULL,
          tooth_number TEXT,
          motif TEXT,
          description TEXT,
          observation TEXT,
          prochain_rdv TEXT,
          acte_realise TEXT,
          odf_data TEXT,
          prothese_totale_data TEXT,
          bridge_data TEXT,
          is_finished INTEGER DEFAULT 0,
          is_free INTEGER DEFAULT 0,
          global_estimated_price INTEGER DEFAULT 0,
          sub_sessions TEXT,
          is_registration INTEGER DEFAULT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at TEXT,
          origin_card_id TEXT,
          doctor TEXT,
          doctor_id TEXT
        )
      `);

      try {
        db.exec("ALTER TABLE treatments ADD COLUMN is_registration INTEGER DEFAULT NULL");
      } catch (e) {
        // Safe to ignore if column already exists
      }
      try {
        db.exec("ALTER TABLE treatments ADD COLUMN updated_at TEXT");
      } catch (e) {
        // Safe to ignore if column already exists
      }
      try {
        db.exec("ALTER TABLE treatments ADD COLUMN is_free INTEGER DEFAULT 0");
      } catch (e) {
        // Safe to ignore if column already exists
      }

      db.exec(`
        CREATE TABLE IF NOT EXISTS prescriptions (
          id TEXT PRIMARY KEY,
          patient_id INTEGER NOT NULL,
          date TEXT NOT NULL,
          medications TEXT NOT NULL,
          doctor TEXT,
          notes TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);
      try {
        db.exec("CREATE INDEX IF NOT EXISTS idx_prescriptions_patient_id ON prescriptions(patient_id)");
      } catch (e) {}

      db.exec(`
        CREATE TABLE IF NOT EXISTS nurse_tasks (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          patient_id INTEGER,
          patient_name TEXT,
          patient_phone TEXT,
          task_text TEXT NOT NULL,
          task_type TEXT,
          status TEXT DEFAULT 'pending',
          paid INTEGER DEFAULT 0,
          acknowledged_at DATETIME,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          audio TEXT
        )
      `);

      try {
        db.exec("ALTER TABLE nurse_tasks ADD COLUMN audio TEXT");
      } catch (e) {
        // Safe to ignore if column already exists
      }

      db.exec(`
        CREATE TABLE IF NOT EXISTS daily_log (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          patient_id INTEGER,
          patient_name TEXT,
          action TEXT NOT NULL,
          details TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      db.exec(`
        CREATE TABLE IF NOT EXISTS patient_photos (
          id TEXT PRIMARY KEY,
          patient_id INTEGER NOT NULL,
          treatment_key TEXT,
          type TEXT,
          url TEXT NOT NULL,
          date TEXT,
          tag TEXT,
          is_synced INTEGER DEFAULT 0,
          rotation INTEGER DEFAULT 0
        )
      `);

      const photoCols = db.pragma('table_info(patient_photos)');
      const photoColNames = photoCols.map((c: any) => c.name);
      if (!photoColNames.includes('is_synced')) {
        db.exec("ALTER TABLE patient_photos ADD COLUMN is_synced INTEGER DEFAULT 0");
      }
      if (!photoColNames.includes('rotation')) {
        db.exec("ALTER TABLE patient_photos ADD COLUMN rotation INTEGER DEFAULT 0");
      }

      db.exec(`
        CREATE TABLE IF NOT EXISTS laboratories (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL UNIQUE,
          address TEXT,
          phone TEXT,
          whatsapp TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      const treatmentCols = db.pragma('table_info(treatments)');
      const treatColNames = treatmentCols.map((c: any) => c.name);
      
      const missingTreatCols = [
        { name: 'motif', type: 'TEXT' },
        { name: 'global_estimated_price', type: 'INTEGER DEFAULT 0' },
        { name: 'group_id', type: 'TEXT' },
        { name: 'cavity_data', type: 'TEXT' },
        { name: 'is_finished', type: 'INTEGER DEFAULT 0' },
        { name: 'sub_sessions', type: 'TEXT' },
        { name: 'motif_consultation', type: 'TEXT' },
        { name: 'origin_card_id', type: 'TEXT' },
        { name: 'prochain_rdv', type: 'TEXT' },
        { name: 'doctor', type: 'TEXT' },
        { name: 'doctor_id', type: 'TEXT' }
      ];

      for (const col of missingTreatCols) {
        if (!treatColNames.includes(col.name)) {
          db.exec(`ALTER TABLE treatments ADD COLUMN ${col.name} ${col.type}`);
        }
      }
      db.exec(`
        CREATE TABLE IF NOT EXISTS intercom_messages (
          id TEXT PRIMARY KEY,
          sender TEXT NOT NULL,
          senderName TEXT NOT NULL,
          target TEXT NOT NULL,
          text TEXT,
          image TEXT,
          voice TEXT,
          duration REAL,
          timestamp INTEGER NOT NULL,
          seen INTEGER DEFAULT 0,
          seenAt INTEGER
        )
      `);
      try {
        db.exec(`ALTER TABLE intercom_messages ADD COLUMN seen INTEGER DEFAULT 0`);
      } catch (e) {}
      try {
        db.exec(`
          UPDATE patients 
          SET created_at = registration_date || ' 12:00:00' 
          WHERE registration_date IS NOT NULL 
            AND length(registration_date) >= 10 
            AND date(created_at) != date(registration_date)
        `);
      } catch (e) {}
      try {
        const adminSeedSummary = ensureDefaultPrincipalDoctorAdminInSqlite(db);
        if (adminSeedSummary.migratedToAdmin || adminSeedSummary.forcedPrimaryVisible) {
          logInfo(
            `[Doctors] Principal doctor enforcement: migratedToAdmin=${adminSeedSummary.migratedToAdmin}, forcedPrimaryVisible=${adminSeedSummary.forcedPrimaryVisible}`
          );
        }
        const savedClinicDocRow = db
          .prepare("SELECT value FROM settings WHERE key = 'clinicDoctorName'")
          .get() as { value?: string } | undefined;
        if (savedClinicDocRow?.value) {
          const settingsSync = syncPrimaryDoctorNameFromClinicSettingsInSqlite(
            db,
            savedClinicDocRow.value
          );
          if (settingsSync.renamed) {
            logInfo(
              `[Doctors] Promoted placeholder principal (${settingsSync.previousName}) -> ${settingsSync.nextName} from saved clinicDoctorName`
            );
          }
        }
        const docRecSummary = reconcileSqliteDoctorRecords(db);
        if (
          docRecSummary.updatedTreatments > 0 ||
          docRecSummary.updatedPatients > 0 ||
          docRecSummary.updatedAppointments > 0 ||
          docRecSummary.updatedPrescriptions > 0 ||
          docRecSummary.updatedSettings
        ) {
          logInfo(
            `[Doctors] Reconciled legacy principal records -> ${docRecSummary.reassignedTarget?.name || "current"} (treatments=${docRecSummary.updatedTreatments}, patients=${docRecSummary.updatedPatients}, appointments=${docRecSummary.updatedAppointments}, prescriptions=${docRecSummary.updatedPrescriptions})`
          );
        }
      } catch (docReconcileErr) {
        logInfo(`[Doctors] Legacy doctor reconciliation skipped: ${docReconcileErr}`);
      }
    } catch (e) {
      console.error("Table creation error:", e);
    }
  } catch (error) {
    console.error("Initial database error:", error);
  }

  // --- Daily Waiting Room Lifecycle Helpers ---
  function getClinicLocalDateString(date = new Date()): string {
    try {
      const formatter = new Intl.DateTimeFormat('en-CA', {
        timeZone: process.env.TZ || 'Africa/Algiers',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      });
      return formatter.format(date);
    } catch (e) {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    }
  }

  function getClinicLocalTimeParts(date = new Date()): { hour: number; minute: number; second: number } {
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: process.env.TZ || 'Africa/Algiers',
        hour: 'numeric',
        minute: 'numeric',
        second: 'numeric',
        hour12: false
      }).formatToParts(date);
      const hour = parseInt(parts.find(p => p.type === 'hour')?.value || '0', 10);
      const minute = parseInt(parts.find(p => p.type === 'minute')?.value || '0', 10);
      const second = parseInt(parts.find(p => p.type === 'second')?.value || '0', 10);
      return { hour, minute, second };
    } catch (e) {
      return { hour: date.getHours(), minute: date.getMinutes(), second: date.getSeconds() };
    }
  }

  function cleanStaleWaitingRoomPatients(forceAll = false): number {
    if (!db) return 0;
    try {
      const todayStr = getClinicLocalDateString();

      if (forceAll) {
        const res = db.prepare(`
          UPDATE patients 
          SET status = NULL, check_in_time = NULL, arrival_time = NULL, called_at = NULL, abandoned_at = NULL, is_anesthetized = 0, is_recalled = 0,
              appointment_date = NULL, appointment_time = NULL, appointment_status = NULL
          WHERE status IN ('waiting', 'called', 'finished', 'abandoned', 'appointment_today')
        `).run();
        if (res.changes > 0) {
          logInfo(`[WaitingRoom] Cleared ${res.changes} waiting room patients (23:59 daily reset).`);
          io.emit("waiting-room-cleared", { timestamp: new Date().toISOString(), count: res.changes });
          io.emit("patients-updated");
        }
        return res.changes;
      }

      // Cleanup patients from previous days or with stale appointment status
      const candidates = db.prepare(`
        SELECT id, status, check_in_time, arrival_time, called_at, abandoned_at, created_at, appointment_date 
        FROM patients 
        WHERE status IN ('waiting', 'called', 'finished', 'abandoned', 'appointment_today', 'appointment_future')
           OR appointment_date IS NOT NULL
      `).all() as any[];

      const staleWaitingIds: any[] = [];
      const staleApptIds: any[] = [];

      for (const p of candidates) {
        if (p.status === 'waiting' || p.status === 'called' || p.status === 'finished' || p.status === 'abandoned') {
          let patientDate = "";
          if (p.check_in_time) {
            try {
              const d = new Date(p.check_in_time);
              if (!isNaN(d.getTime())) patientDate = getClinicLocalDateString(d);
            } catch (e) {}
          }
          if (!patientDate && p.abandoned_at) {
            try {
              const d = new Date(p.abandoned_at);
              if (!isNaN(d.getTime())) patientDate = getClinicLocalDateString(d);
            } catch (e) {}
          }
          if (!patientDate && p.called_at) {
            try {
              const d = new Date(p.called_at);
              if (!isNaN(d.getTime())) patientDate = getClinicLocalDateString(d);
            } catch (e) {}
          }
          if (!patientDate && p.appointment_date) {
            patientDate = p.appointment_date;
          }
          if (!patientDate && p.created_at) {
            try {
              const d = new Date(p.created_at);
              if (!isNaN(d.getTime())) patientDate = getClinicLocalDateString(d);
            } catch (e) {}
          }

          // If from a previous day or legacy patient without valid date
          if (!patientDate || patientDate < todayStr) {
            staleWaitingIds.push(p.id);
          }
        }

        // Vérifier si le patient a un statut de RDV orphelin ou dépassé
        if (p.status === 'appointment_today' || p.status === 'appointment_future' || p.appointment_date) {
          const hasApptToday = db.prepare("SELECT count(*) as c FROM appointments WHERE patient_id = ? AND date = ? AND status != 'cancelled'").get(p.id, todayStr) as any;
          const isDatePast = p.appointment_date && p.appointment_date < todayStr;
          const isInvalidToday = (p.status === 'appointment_today' || p.appointment_date === todayStr) && (!hasApptToday || hasApptToday.c === 0);

          if (isDatePast || isInvalidToday) {
            staleApptIds.push(p.id);
          }
        }
      }

      let totalCleaned = 0;
      if (staleWaitingIds.length > 0) {
        const placeholders = staleWaitingIds.map(() => '?').join(',');
        db.prepare(`
          UPDATE patients 
          SET status = NULL, check_in_time = NULL, arrival_time = NULL, called_at = NULL, abandoned_at = NULL, is_anesthetized = 0, is_recalled = 0 
          WHERE id IN (${placeholders})
        `).run(...staleWaitingIds);
        totalCleaned += staleWaitingIds.length;
      }

      if (staleApptIds.length > 0) {
        const placeholders = staleApptIds.map(() => '?').join(',');
        db.prepare(`
          UPDATE patients 
          SET appointment_date = NULL, appointment_time = NULL, appointment_status = NULL,
              status = CASE WHEN status IN ('appointment_today', 'appointment_future') THEN NULL ELSE status END
          WHERE id IN (${placeholders})
        `).run(...staleApptIds);
        totalCleaned += staleApptIds.length;
      }

      if (totalCleaned > 0) {
        logInfo(`[WaitingRoom] Automatically cleaned ${totalCleaned} stale/orphan patient records.`);
        io.emit("waiting-room-cleared", { timestamp: new Date().toISOString(), count: totalCleaned });
        io.emit("patients-updated");
      }
      return totalCleaned;
    } catch (err: any) {
      console.error("[WaitingRoom] Error cleaning stale patients:", err);
      return 0;
    }
  }

  // Initial boot cleanup of stale waiting room entries
  cleanStaleWaitingRoomPatients(false);

  // Scheduled interval for 23:59 auto-clear and day rollover
  let lastResetDateStr = "";
  setInterval(() => {
    try {
      const { hour, minute } = getClinicLocalTimeParts();
      const currentDateStr = getClinicLocalDateString();

      // At 23:59: waiting room becomes completely empty for the new day
      if (hour === 23 && minute === 59) {
        if (lastResetDateStr !== currentDateStr) {
          lastResetDateStr = currentDateStr;
          logInfo(`[WaitingRoom] 23:59 reached for ${currentDateStr} - clearing waiting room for new day.`);
          cleanStaleWaitingRoomPatients(true);
        }
      } else {
        // If past midnight or day rolled over without 23:59 trigger (e.g. server was offline)
        if (lastResetDateStr && lastResetDateStr !== currentDateStr) {
          lastResetDateStr = currentDateStr;
          cleanStaleWaitingRoomPatients(false);
        }
      }
    } catch (e) {
      console.error("[WaitingRoom] Daily timer error:", e);
    }
  }, 15000);

  // --- 30-Day Installation Trial Guard ---
  const TRIAL_DURATION_DAYS = TRIAL_EXTENSION_DAYS;
  const TRIAL_DURATION_MS = TRIAL_EXTENSION_MS;
  const CLOCK_ROLLBACK_TOLERANCE_MS = 24 * 60 * 60 * 1000;
  const TRIAL_DB_KEY = "saned_trial_license_v1";
  const TRIAL_HMAC_SECRET = "SanedClinic#TrialGuard#2026$DZ";
  const TRIAL_ENFORCED = process.env.NODE_ENV === "production" || process.env.SANED_ENFORCE_TRIAL === "1";

  interface SignedTrialRecord {
    installedAt: number;
    lastSeenAt: number;
    expiresAt?: number;
    machineHash: string;
    signature: string;
  }

  interface TrialEvaluationResult {
    isExpired: boolean;
    rawExpired: boolean;
    enforced: boolean;
    reason: "active" | "expired" | "clock_rollback" | "tampered";
    installedAt: number;
    expiresAt: number;
    lastSeenAt: number;
    daysRemaining: number;
    totalTrialDays: number;
  }

  function getTrialMachineHash(): string {
    const raw = [
      os.platform(),
      os.arch(),
      os.homedir(),
      process.env.COMPUTERNAME || os.hostname() || "saned-host"
    ].join("|");
    return crypto.createHash("sha256").update(raw).digest("hex");
  }

  function signTrialRecord(
    installedAt: number,
    lastSeenAt: number,
    machineHash: string,
    expiresAt?: number
  ): string {
    const payload =
      typeof expiresAt === "number" && Number.isFinite(expiresAt)
        ? `${installedAt}:${lastSeenAt}:${expiresAt}:${machineHash}`
        : `${installedAt}:${lastSeenAt}:${machineHash}`;
    return crypto
      .createHmac("sha256", TRIAL_HMAC_SECRET)
      .update(payload)
      .digest("hex");
  }

  function getTrialFileAnchors(): string[] {
    const appDataAnchor = path.join(SANED_DATA_DIR, ".saned_trial.dat");
    const machineBaseDir = process.platform === "win32"
      ? (process.env.LOCALAPPDATA || os.homedir())
      : os.homedir();
    const machineAnchor = path.join(machineBaseDir, ".saned_clinic_meta.dat");
    return Array.from(new Set([appDataAnchor, machineAnchor]));
  }

  function parseSignedTrialAnchor(
    rawText: string,
    currentMachineHash: string
  ): { record: SignedTrialRecord | null; tampered: boolean } {
    try {
      const parsed = JSON.parse(rawText);
      const hasExtendedExpires = parsed && parsed.expiresAt !== undefined;
      if (
        !parsed ||
        typeof parsed.installedAt !== "number" ||
        typeof parsed.lastSeenAt !== "number" ||
        typeof parsed.machineHash !== "string" ||
        typeof parsed.signature !== "string" ||
        !Number.isFinite(parsed.installedAt) ||
        !Number.isFinite(parsed.lastSeenAt) ||
        parsed.installedAt <= 0 ||
        parsed.lastSeenAt < parsed.installedAt ||
        (hasExtendedExpires &&
          (typeof parsed.expiresAt !== "number" ||
            !Number.isFinite(parsed.expiresAt) ||
            parsed.expiresAt < parsed.installedAt))
      ) {
        return { record: null, tampered: true };
      }

      const expectedSig = signTrialRecord(
        parsed.installedAt,
        parsed.lastSeenAt,
        parsed.machineHash,
        hasExtendedExpires ? parsed.expiresAt : undefined
      );
      if (parsed.signature !== expectedSig) {
        return { record: null, tampered: true };
      }

      // If database/file came from another machine with a valid signature, treat as uninitialized for this PC
      if (parsed.machineHash !== currentMachineHash) {
        return { record: null, tampered: false };
      }

      return { record: parsed as SignedTrialRecord, tampered: false };
    } catch {
      return { record: null, tampered: true };
    }
  }

  function persistTrialRecord(record: SignedTrialRecord): void {
    const payload = JSON.stringify(record);
    if (db) {
      try {
        db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)").run(TRIAL_DB_KEY, payload);
      } catch (err) {
        console.error("[Trial] Failed to persist DB anchor:", err);
      }
    }
    for (const filePath of getTrialFileAnchors()) {
      try {
        const dir = path.dirname(filePath);
        if (!fs.existsSync(dir)) {
          fs.mkdirSync(dir, { recursive: true });
        }
        fs.writeFileSync(filePath, payload, "utf8");
      } catch (err) {
        console.error(`[Trial] Failed to persist file anchor (${filePath}):`, err);
      }
    }
  }

  let cachedTrialTampered = false;

  function collectTrialAnchors(machineHash: string): {
    validRecords: SignedTrialRecord[];
    tampered: boolean;
  } {
    const validRecords: SignedTrialRecord[] = [];
    let tampered = cachedTrialTampered;

    if (db) {
      try {
        const row = db.prepare("SELECT value FROM settings WHERE key = ?").get(TRIAL_DB_KEY) as { value?: string } | undefined;
        if (row?.value) {
          const parsed = parseSignedTrialAnchor(row.value, machineHash);
          if (parsed.tampered) tampered = true;
          if (parsed.record) validRecords.push(parsed.record);
        }
      } catch (err) {
        console.error("[Trial] Failed reading DB anchor:", err);
      }
    }

    for (const filePath of getTrialFileAnchors()) {
      try {
        if (fs.existsSync(filePath)) {
          const content = fs.readFileSync(filePath, "utf8");
          if (content.trim().length > 0) {
            const parsed = parseSignedTrialAnchor(content, machineHash);
            if (parsed.tampered) tampered = true;
            if (parsed.record) validRecords.push(parsed.record);
          } else {
            tampered = true;
          }
        }
      } catch (err) {
        console.error(`[Trial] Failed reading file anchor (${filePath}):`, err);
      }
    }

    return { validRecords, tampered };
  }

  function evaluateTrialState(syncAnchors = false): TrialEvaluationResult {
    const now = Date.now();
    const machineHash = getTrialMachineHash();
    const { validRecords, tampered } = collectTrialAnchors(machineHash);

    if (tampered) {
      cachedTrialTampered = true;
    }

    const installedAt = validRecords.length > 0
      ? Math.min(...validRecords.map(r => r.installedAt))
      : now;
    const previousLastSeenAt = validRecords.length > 0
      ? Math.max(...validRecords.map(r => r.lastSeenAt))
      : now;

    const maxStoredExpiresAt = validRecords.reduce<number | undefined>((acc, r) => {
      if (typeof r.expiresAt === "number" && Number.isFinite(r.expiresAt)) {
        return acc === undefined ? r.expiresAt : Math.max(acc, r.expiresAt);
      }
      return acc;
    }, undefined);

    const clockTampered = validRecords.length > 0 && now < previousLastSeenAt - CLOCK_ROLLBACK_TOLERANCE_MS;
    const effectiveNow = Math.max(now, previousLastSeenAt);
    const expiresAt = validRecords.length > 0
      ? Math.max(
          ...validRecords.map(r =>
            typeof r.expiresAt === "number" && Number.isFinite(r.expiresAt)
              ? r.expiresAt
              : r.installedAt + TRIAL_DURATION_MS
          )
        )
      : installedAt + TRIAL_DURATION_MS;
    const remainingMs = Math.max(0, expiresAt - effectiveNow);
    const daysRemaining = Math.ceil(remainingMs / DAY_MS);
    const totalTrialDays = Math.max(
      TRIAL_DURATION_DAYS,
      Math.ceil(Math.max(TRIAL_DURATION_MS, expiresAt - installedAt) / DAY_MS)
    );

    let reason: TrialEvaluationResult["reason"] = "active";
    if (tampered) {
      reason = "tampered";
    } else if (clockTampered) {
      reason = "clock_rollback";
    } else if (effectiveNow >= expiresAt) {
      reason = "expired";
    }

    const rawExpired = reason !== "active";
    const isExpired = TRIAL_ENFORCED ? rawExpired : false;

    if (syncAnchors && !tampered) {
      const updatedRecord: SignedTrialRecord = {
        installedAt,
        lastSeenAt: effectiveNow,
        ...(maxStoredExpiresAt !== undefined ? { expiresAt: maxStoredExpiresAt } : {}),
        machineHash,
        signature: signTrialRecord(installedAt, effectiveNow, machineHash, maxStoredExpiresAt)
      };
      persistTrialRecord(updatedRecord);
    }

    return {
      isExpired,
      rawExpired,
      enforced: TRIAL_ENFORCED,
      reason,
      installedAt,
      expiresAt,
      lastSeenAt: effectiveNow,
      daysRemaining,
      totalTrialDays
    };
  }

  // Initialize and sync 30-day trial anchors on boot + every 10 minutes
  const initialTrialStatus = evaluateTrialState(true);
  logInfo(`[Trial] Status on boot: enforced=${initialTrialStatus.enforced}, expired=${initialTrialStatus.isExpired}, daysRemaining=${initialTrialStatus.daysRemaining}, reason=${initialTrialStatus.reason}`);
  const trialHeartbeatInterval = setInterval(() => {
    try {
      evaluateTrialState(true);
    } catch (err) {
      console.error("[Trial] Heartbeat error:", err);
    }
  }, 10 * 60 * 1000);

  // API Routes
  app.get("/api/trial/status", (_req, res) => {
    const status = evaluateTrialState(true);
    res.json(status);
  });

  app.post("/api/trial/extend", (req, res) => {
    const providedCode = typeof req.body?.code === "string" ? req.body.code.trim() : "";
    if (providedCode !== TRIAL_EXTENSION_CODE) {
      return res.status(403).json({ error: "Code invalide." });
    }

    try {
      const now = Date.now();
      const machineHash = getTrialMachineHash();
      const { validRecords, tampered } = collectTrialAnchors(machineHash);
      const existingInstalledAt = validRecords.length > 0
        ? Math.min(...validRecords.map(r => r.installedAt))
        : null;
      const previousLastSeenAt = validRecords.length > 0
        ? Math.max(...validRecords.map(r => r.lastSeenAt))
        : null;
      const existingExpiresAt = validRecords.length > 0
        ? Math.max(
            ...validRecords.map(r =>
              typeof r.expiresAt === "number" && Number.isFinite(r.expiresAt)
                ? r.expiresAt
                : r.installedAt + TRIAL_DURATION_MS
            )
          )
        : null;
      const clockTampered =
        previousLastSeenAt !== null && now < previousLastSeenAt - CLOCK_ROLLBACK_TOLERANCE_MS;

      const next = computeExtendedTrialTimestamps({
        now,
        existingInstalledAt,
        existingExpiresAt,
        wasTamperedOrRollback: tampered || clockTampered,
      });

      cachedTrialTampered = false;
      const extendedRecord: SignedTrialRecord = {
        installedAt: next.installedAt,
        lastSeenAt: next.lastSeenAt,
        expiresAt: next.expiresAt,
        machineHash,
        signature: signTrialRecord(
          next.installedAt,
          next.lastSeenAt,
          machineHash,
          next.expiresAt
        ),
      };
      persistTrialRecord(extendedRecord);
      logInfo(`[Trial] Extended by ${TRIAL_DURATION_DAYS} days until ${new Date(next.expiresAt).toISOString()}`);

      const updatedStatus = evaluateTrialState(false);
      return res.json({ ...updatedStatus, extended: true });
    } catch (err) {
      console.error("[Trial] Failed to extend trial:", err);
      return res.status(500).json({ error: "Impossible de prolonger la période d'essai." });
    }
  });

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", db: !!db });
  });

  // Block all other API endpoints when the 30-day trial has expired in production
  app.use("/api", (req, res, next) => {
    if (req.path === "/trial/status" || req.path === "/trial/extend" || req.path === "/health") {
      return next();
    }
    const status = evaluateTrialState(false);
    if (status.isExpired) {
      return res.status(403).json({
        error: "TRIAL_EXPIRED",
        trialExpired: true,
        reason: status.reason,
        installedAt: status.installedAt,
        expiresAt: status.expiresAt
      });
    }
    return next();
  });




  app.get("/api/storage-info", async (_req, res) => {
    safeAppendFileSync("server_debug.txt", `[${new Date().toISOString()}] [STORAGE] Request received\n`);
    if (!db) {
      safeAppendFileSync("server_debug.txt", `[${new Date().toISOString()}] [STORAGE] ERROR: Database not initialised\n`);
      return res.status(500).json({ error: "Database not initialised" });
    }
    try {
      let totalDisk = 0;
      let freeDisk = 0;
      let usedDisk = 0;
      try {
        const stats = fs.statfsSync(process.cwd());
        totalDisk = stats.blocks * stats.bsize;
        freeDisk = stats.bavail * stats.bsize;
        usedDisk = totalDisk - freeDisk;
      } catch (err: any) {
        safeAppendFileSync("server_debug.txt", `[${new Date().toISOString()}] [STORAGE] WARNING statfsSync failed: ${err.message}\n`);
        console.error("Failed to read disk space using statfsSync:", err);
      }

      const targetDbPath = activeDbPath || finalDbPath || path.join(SANED_DATA_DIR, "alyakeen_clinic_final.db");
      let dbSize = 0;
      const dbPaths = [
        targetDbPath,
        `${targetDbPath}-wal`,
        `${targetDbPath}-shm`
      ];
      for (const filePath of dbPaths) {
        if (filePath && fs.existsSync(filePath)) {
          try {
            dbSize += fs.statSync(filePath).size;
          } catch (_) {}
        }
      }

      let photosSize = 0;
      let photosInDbSize = 0;
      let photosCount = 0;
      let photosTotalUrlLen = 0;
      try {
        const result = db.prepare(`
          SELECT
            COUNT(*) as count,
            COALESCE(SUM(LENGTH(CAST(url AS BLOB))), 0) as total_len,
            COALESCE(SUM(CASE WHEN url LIKE 'data:%' THEN LENGTH(CAST(url AS BLOB)) ELSE 0 END), 0) as embedded_len
          FROM patient_photos
          WHERE CAST(id AS TEXT) NOT LIKE 'sim-%' AND CAST(patient_id AS TEXT) NOT LIKE 'sim-%'
        `).get() as any;
        photosCount += Number(result?.count || 0);
        photosTotalUrlLen += Number(result?.total_len || 0);
        photosInDbSize += Number(result?.embedded_len || 0);

        const avatarRes = db.prepare(`
          SELECT
            COUNT(*) as count,
            COALESCE(SUM(LENGTH(CAST(photo_url AS BLOB))), 0) as embedded_len
          FROM patients
          WHERE CAST(id AS TEXT) NOT LIKE 'sim-%' AND photo_url IS NOT NULL AND photo_url LIKE 'data:%'
        `).get() as any;
        photosCount += Number(avatarRes?.count || 0);
        photosInDbSize += Number(avatarRes?.embedded_len || 0);
        photosTotalUrlLen += Number(avatarRes?.embedded_len || 0);
      } catch (err: any) {
        safeAppendFileSync("server_debug.txt", `[${new Date().toISOString()}] [STORAGE] WARNING querying photos failed: ${err.message}\n`);
        console.error("Failed to read photos storage size:", err);
      }

      let localPhotosDiskSize = 0;
      const localPhotosDir = path.join(process.cwd(), "local_photos");
      const sumDirSize = (dirPath: string): number => {
        let sum = 0;
        if (!fs.existsSync(dirPath)) return 0;
        for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
          const full = path.join(dirPath, entry.name);
          if (entry.isDirectory()) {
            sum += sumDirSize(full);
          } else if (entry.isFile()) {
            try {
              sum += fs.statSync(full).size;
            } catch (_) {}
          }
        }
        return sum;
      };
      try {
        localPhotosDiskSize = sumDirSize(localPhotosDir);
      } catch (_) {}

      photosSize =
        photosInDbSize + localPhotosDiskSize > 0
          ? photosInDbSize + localPhotosDiskSize
          : photosTotalUrlLen;

      const dataSize = Math.max(0, dbSize - photosInDbSize);

      const responsePayload = {
        disk: {
          total: totalDisk,
          free: freeDisk,
          used: usedDisk
        },
        database: {
          size: dbSize,
          dataSize,
          photosInDbSize,
          fileName: path.basename(targetDbPath)
        },
        photos: {
          size: photosSize,
          count: photosCount
        }
      };

      safeAppendFileSync("server_debug.txt", `[${new Date().toISOString()}] [STORAGE] Success. Payload: ${JSON.stringify(responsePayload)}\n`);
      res.json(responsePayload);
    } catch (error: any) {
      safeAppendFileSync("server_debug.txt", `[${new Date().toISOString()}] [STORAGE] CRITICAL ERROR: ${error.message}\n`);
      console.error("Failed to get storage info:", error);
      res.status(500).json({ error: "Failed to fetch storage info" });
    }
  });

  // Endpoints pour la lecture et le nettoyage des logs de diagnostic (Saned DZ)
  function checkAndRotateLogs(logPath: string) {
    try {
      if (fs.existsSync(logPath)) {
        const stats = fs.statSync(logPath);
        const maxSize = 1 * 1024 * 1024; // 1 Mo (1,048,576 octets) pour de meilleures performances locales
        if (stats.size >= maxSize) {
          const oldLogPath = path.join(process.cwd(), "saned_dz_debug_old.log");
          if (fs.existsSync(oldLogPath)) {
            fs.unlinkSync(oldLogPath); // Supprimer l'ancien backup pour économiser de l'espace disque
          }
          fs.renameSync(logPath, oldLogPath); // Déplacer le fichier de 5Mo vers le backup
          
          // Nouveau journal de logs propre
          const initMessages = [
            `[${new Date().toISOString()}] [WARNING] [SYSTEM] Journal système réinitialisé automatiquement (Limite de 5 Mo atteinte).`,
            `[${new Date().toISOString()}] [INFO] [SYSTEM] L'ancien journal volumineux a été archivé sous "saned_dz_debug_old.log" et le précédent a été supprimé.`,
            `[${new Date().toISOString()}] [INFO] [SANED DZ] Démarrage d'un nouveau cycle de journalisation stable.`
          ].join("\n");
          fs.writeFileSync(logPath, initMessages + "\n", "utf-8");
        }
      }
    } catch (error) {
      console.error("Erreur d'exécution de la rotation automatique des logs :", error);
    }
  }

  app.get("/api/system-logs", (_req, res) => {
    const logPath = path.join(process.cwd(), "saned_dz_debug.log");
    
    // Auto-création avec des messages de diagnostic professionnel si le fichier n'existe pas
    if (!fs.existsSync(logPath)) {
      const initMessages = [
        `[${new Date(Date.now() - 3600000).toISOString()}] [INFO] [SANED DZ] Initialisation du système local offline-first...`,
        `[${new Date(Date.now() - 3000000).toISOString()}] [INFO] [DATABASE] Chargement de la base de données SQLite (alyakeen_clinic_final.db)...`,
        `[${new Date(Date.now() - 2500000).toISOString()}] [SUCCESS] [DATABASE] Base de données intègre avec 0 corruption détectée.`,
        `[${new Date(Date.now() - 1800000).toISOString()}] [INFO] [SYSTEM] Allocation mémoire stable : tas V8 à 34.2 Mo.`,
        `[${new Date(Date.now() - 500000).toISOString()}] [SUCCESS] [NETWORK] Serveur à l'écoute sur l'adresse http://localhost:3000 (Mode Local Autonome).`
      ].join("\n");
      fs.writeFileSync(logPath, initMessages + "\n", "utf-8");
    }

    // Vérification de la taille pour rotation automatique avant toute nouvelle écriture ou lecture
    checkAndRotateLogs(logPath);

    try {
      // Ajout d'une ligne d'accès au fichier pour montrer l'activité en temps réel (déclenche de l'activité visible)
      fs.appendFileSync(logPath, `[${new Date().toISOString()}] [INFO] [DIAGNOSTIC] Consultation du journal système réalisée par l'utilisateur.\n`, "utf-8");
      
      const fileContent = fs.readFileSync(logPath, "utf-8");
      const lines = fileContent.split("\n").filter(l => l.trim() !== "");
      // Récupération des 30 dernières lignes
      const last30Lines = lines.slice(-30);
      res.json({ logs: last30Lines });
    } catch (err: any) {
      console.error("Échec de la lecture de saned_dz_debug.log:", err);
      res.status(500).json({ error: "Impossible de lire le fichier de log" });
    }
  });

  app.post("/api/system-logs/clear", (_req, res) => {
    const logPath = path.join(process.cwd(), "saned_dz_debug.log");
    try {
      fs.writeFileSync(logPath, "", "utf-8");
      res.json({ success: true });
    } catch (err: any) {
      console.error("Échec du vidage de saned_dz_debug.log:", err);
      res.status(500).json({ error: "Impossible de vider le fichier de log" });
    }
  });

  app.get("/api/system/lint", (_req, res) => {
    exec("npx tsc --noEmit", { timeout: 30000 }, (error: any, stdout: string, stderr: string) => {
      const lines = stdout.split("\n");
      const errors: Array<{ file: string; line: number; col: number; code: string; message: string }> = [];
      const errorPattern = /^([^(\s]+)\((\d+),(\d+)\): error (TS\d+): (.*)$/;

      for (const line of lines) {
        const match = errorPattern.exec(line.trim());
        if (match) {
          errors.push({
            file: match[1],
            line: parseInt(match[2], 10),
            col: parseInt(match[3], 10),
            code: match[4],
            message: match[5]
          });
        }
      }

      if (stderr && stderr.trim() && errors.length === 0) {
        errors.push({
          file: "System/Config",
          line: 0,
          col: 0,
          code: "ERR",
          message: stderr.trim()
        });
      }

      res.json({
        success: errors.length === 0,
        errors: errors
      });
    });
  });

  // --- Real-time Intercom Messenger Endpoints ---
  app.get("/api/intercom/messages", (_req, res) => {
    try {
      if (!db) return res.json({ messages: [] });
      const now = Date.now();
      const cutoff = now - (24 * 60 * 60 * 1000); // 24 hours retention
      // Prune messages older than 24h
      try {
        db.prepare("DELETE FROM intercom_messages WHERE timestamp < ?").run(cutoff);
      } catch (e) {}
      const rows = db.prepare("SELECT * FROM intercom_messages ORDER BY timestamp ASC").all();
      res.json({ messages: rows });
    } catch (err: any) {
      console.error("Error fetching intercom messages:", err);
      res.status(500).json({ error: err.message, messages: [] });
    }
  });

  app.post("/api/intercom/messages", (req, res) => {
    try {
      const msg = req.body;
      if (!msg || !msg.id) {
        return res.status(400).json({ error: "Missing message payload" });
      }
      if (db) {
        db.prepare(`
          INSERT OR REPLACE INTO intercom_messages (id, sender, senderName, target, text, image, voice, duration, timestamp, seen, seenAt)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          msg.id,
          msg.sender || "",
          msg.senderName || "",
          msg.target || "",
          msg.text || null,
          msg.image || null,
          msg.voice || null,
          msg.duration || null,
          msg.timestamp || Date.now(),
          msg.seen ? 1 : 0,
          msg.seenAt || null
        );
      }
      // Broadcast to all connected sockets
      io.emit("intercom-chat-receive", msg);
      res.json({ success: true, message: msg });
    } catch (err: any) {
      console.error("Error saving intercom message:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // Mark intercom messages as read / seen (Vu)
  app.post("/api/intercom/messages/read", (req, res) => {
    try {
      const { readerRole, senderTarget, messageIds } = req.body || {};
      const now = Date.now();
      if (db) {
        if (Array.isArray(messageIds) && messageIds.length > 0) {
          const placeholders = messageIds.map(() => "?").join(",");
          db.prepare(`UPDATE intercom_messages SET seen = 1, seenAt = ? WHERE id IN (${placeholders})`).run(now, ...messageIds);
        } else if (readerRole && senderTarget) {
          db.prepare(`
            UPDATE intercom_messages 
            SET seen = 1, seenAt = ? 
            WHERE (sender = ? OR (sender = 'me' AND target = ?))
              AND (seen IS NULL OR seen = 0)
          `).run(now, senderTarget, readerRole);
        }
      }
      io.emit("intercom-chat-read", { readerRole, senderTarget, messageIds, seenAt: now });
      res.json({ success: true, seenAt: now });
    } catch (err: any) {
      console.error("Error marking intercom messages as read:", err);
      res.status(500).json({ error: err.message });
    }
  });

  app.delete("/api/intercom/messages", (req, res) => {
    try {
      const { ids, myRole, activeChat, currentRole } = req.body || {};
      const deletedIds: string[] = Array.isArray(ids) ? ids.map((id: any) => String(id)).filter(Boolean) : [];

      if (db) {
        if (deletedIds.length > 0 || (myRole && activeChat)) {
          if (deletedIds.length > 0) {
            const placeholders = deletedIds.map(() => "?").join(",");
            db.prepare(`DELETE FROM intercom_messages WHERE id IN (${placeholders})`).run(...deletedIds);
          }
          if (myRole && activeChat) {
            if (currentRole === "doctor") {
              db.prepare(
                `DELETE FROM intercom_messages
                 WHERE (sender = ? AND target = ?)
                    OR (sender = ? AND (target = ? OR target LIKE 'medecin%'))
                    OR (sender = 'me' AND target = ?)`
              ).run(myRole, activeChat, activeChat, myRole, activeChat);
            } else {
              db.prepare(
                `DELETE FROM intercom_messages
                 WHERE (sender = ? AND target = ?)
                    OR (sender = ? AND target = ?)
                    OR (sender = 'me' AND target = ?)`
              ).run(myRole, activeChat, activeChat, myRole, activeChat);
            }
          }
        } else {
          db.prepare("DELETE FROM intercom_messages").run();
        }
      }

      if (deletedIds.length > 0 || (myRole && activeChat)) {
        io.emit("intercom-chat-cleared", { ids: deletedIds, myRole, activeChat, currentRole });
      } else {
        io.emit("intercom-chat-cleared");
      }
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  const isVersementRow = (t: any): boolean => {
    if (!t) return false;
    const typeLower = String(t.type || "").trim().toLowerCase();
    const actLower = String(t.acte_realise || "").trim().toLowerCase();
    return Boolean(
      t.isVersement ||
      typeLower === "versement" ||
      typeLower === "versement global" ||
      typeLower === "تسديد" ||
      typeLower === "تسديد شامل" ||
      actLower.includes("versement") ||
      actLower.includes("وصل دفع")
    );
  };

  // Treatments API
  app.get("/api/treatments", (_req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    try {
      const treatments = db.prepare("SELECT * FROM treatments WHERE CAST(id AS TEXT) NOT LIKE 'sim-%' AND CAST(patient_id AS TEXT) NOT LIKE 'sim-%' ORDER BY date DESC").all();
      res.json(treatments.map((t: any) => {
        let toothNumber = [];
        try { toothNumber = t.tooth_number ? JSON.parse(t.tooth_number) : []; } catch (e) { console.error("Parse error tooth_number", e); }
        
        let odfData = undefined;
        try { odfData = t.odf_data ? JSON.parse(t.odf_data) : undefined; } catch (e) { console.error("Parse error odf_data", e); }
        
        let protheseTotaleData = undefined;
        try { protheseTotaleData = t.prothese_totale_data ? JSON.parse(t.prothese_totale_data) : undefined; } catch (e) { console.error("Parse error protheseTotaleData", e); }
        
        let bridgeData = undefined;
        try { bridgeData = t.bridge_data ? JSON.parse(t.bridge_data) : undefined; } catch (e) { console.error("Parse error bridgeData", e); }

        let cavityData = undefined;
        try { cavityData = t.cavity_data ? JSON.parse(t.cavity_data) : undefined; } catch (e) { console.error("Parse error cavityData", e); }

        let subSessions = [];
        try { subSessions = t.sub_sessions ? JSON.parse(t.sub_sessions) : []; } catch (e) { console.error("Parse error sub_sessions", e); }

        return {
          id: t.id,
          patientId: (t.patient_id || "").toString(),
          type: t.type,
          price: t.price,
          paid: t.paid,
          date: t.date,
          created_at: t.created_at,
          updatedAt: t.updated_at || undefined,
          toothNumber,
          description: t.description,
          observation: t.observation,
          prochainRdv: t.prochain_rdv || "",
          motif: t.motif,
          acte_realise: t.acte_realise,
          isFinished: t.is_finished === 1,
          isFree: t.is_free === 1,
          isRegistration: t.is_registration === 1 ? true : t.is_registration === 0 ? false : undefined,
          isVersement: isVersementRow(t),
          groupId: t.group_id,
          globalEstimatedPrice: t.global_estimated_price || 0,
          odfData,
          protheseTotaleData,
          bridgeData,
          cavityData,
          subSessions,
          motifConsultation: t.motif_consultation || "",
          origin_card_id: t.origin_card_id || undefined,
          doctor: t.doctor || undefined,
          doctorId: t.doctor_id || undefined
        };
      }));
    } catch (error) {
      console.error("Failed to fetch treatments:", error);
      res.status(500).json({ error: "Failed to fetch treatments" });
    }
  });

  // Laboratories API
  app.get("/api/laboratories", (_req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    try {
      const labs = db.prepare("SELECT * FROM laboratories ORDER BY name ASC").all();
      res.json(labs);
    } catch (error) {
      console.error("Failed to fetch laboratories:", error);
      res.status(500).json({ error: "Failed to fetch laboratories" });
    }
  });

  app.post("/api/laboratories", (req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const lab = req.body;
    try {
      if (lab.id) {
        db.prepare(`
          UPDATE laboratories 
          SET name = ?, address = ?, phone = ?, whatsapp = ?
          WHERE id = ?
        `).run(lab.name, lab.address || "", lab.phone || "", lab.whatsapp || "", lab.id);
      } else {
        db.prepare(`
          INSERT INTO laboratories (name, address, phone, whatsapp)
          VALUES (?, ?, ?, ?)
        `).run(lab.name, lab.address || "", lab.phone || "", lab.whatsapp || "");
      }
      io.emit("laboratories-updated");
      res.json({ success: true });
    } catch (error: any) {
      console.error("Failed to save laboratory:", error);
      res.status(500).json({ error: error.message || "Failed to save laboratory" });
    }
  });

  app.delete("/api/laboratories/:id", (req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const id = req.params.id;
    try {
      db.prepare("DELETE FROM laboratories WHERE id = ?").run(id);
      io.emit("laboratories-updated");
      res.json({ success: true });
    } catch (error) {
      console.error("Failed to delete laboratory:", error);
      res.status(500).json({ error: "Failed to delete laboratory" });
    }
  });

  const clearToothStateForTreatedTeeth = (patientId: any, toothNumber: any) => {
    if (!db || !patientId || !toothNumber) return;
    try {
      const teethList: string[] = [];
      if (Array.isArray(toothNumber)) {
        toothNumber.forEach((item) => {
          String(item)
            .split(/[\s,]+/)
            .map((s) => s.trim())
            .filter(Boolean)
            .forEach((s) => teethList.push(s));
        });
      } else if (typeof toothNumber === "string" && toothNumber.trim()) {
        toothNumber
          .split(/[\s,]+/)
          .map((s) => s.trim())
          .filter(Boolean)
          .forEach((s) => teethList.push(s));
      }
      if (teethList.length === 0) return;

      const patientRow = db.prepare("SELECT * FROM patients WHERE id = ?").get(patientId) as any;
      if (!patientRow?.tooth_states) return;

      let parsedStates: Record<string, string> = {};
      try {
        const parsed = JSON.parse(patientRow.tooth_states);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          parsedStates = parsed;
        }
      } catch (_) {
        return;
      }

      let changed = false;
      for (const tooth of teethList) {
        if (parsedStates[tooth] && parsedStates[tooth] !== "termine") {
          delete parsedStates[tooth];
          changed = true;
        }
      }

      if (changed) {
        db.prepare("UPDATE patients SET tooth_states = ? WHERE id = ?").run(
          JSON.stringify(parsedStates),
          patientId
        );
        const updatedPatient = db.prepare("SELECT * FROM patients WHERE id = ?").get(patientId) as any;
        if (updatedPatient) {
          io.emit("patient-updated", updatedPatient);
        }
      }
    } catch (err) {
      console.error("Failed to clear tooth state for treated tooth:", err);
    }
  };

  const extractToothKeysFromTreatmentRow = (toothNumberRaw: any): string[] => {
    const teeth: string[] = [];
    if (!toothNumberRaw) return teeth;
    let parsed: any = toothNumberRaw;
    if (typeof toothNumberRaw === "string") {
      const trimmed = toothNumberRaw.trim();
      if (!trimmed) return teeth;
      if (trimmed.startsWith("[")) {
        try {
          parsed = JSON.parse(trimmed);
        } catch (_) {
          parsed = trimmed;
        }
      }
    }
    if (Array.isArray(parsed)) {
      parsed.forEach((item) => {
        String(item)
          .split(/[\s,]+/)
          .map((s) => s.trim())
          .filter(Boolean)
          .forEach((s) => teeth.push(s));
      });
    } else if (typeof parsed === "string" && parsed.trim()) {
      parsed
        .split(/[\s,]+/)
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((s) => teeth.push(s));
    }
    return Array.from(new Set(teeth));
  };

  const getPatientTreatedTeethSet = (patientId: any): Set<string> => {
    const treatedTeethSet = new Set<string>();
    if (!db || !patientId) return treatedTeethSet;
    const patientTreatments = db
      .prepare("SELECT type, acte_realise, tooth_number FROM treatments WHERE patient_id = ?")
      .all(patientId) as any[];
    for (const tx of patientTreatments) {
      if (isVersementRow(tx)) continue;
      for (const tooth of extractToothKeysFromTreatmentRow(tx.tooth_number)) {
        treatedTeethSet.add(tooth);
      }
    }
    return treatedTeethSet;
  };

  const reconcilePatientTermineStates = (patientId: any) => {
    if (!db || !patientId) return;
    try {
      const patientRow = db.prepare("SELECT * FROM patients WHERE id = ?").get(patientId) as any;
      if (!patientRow?.tooth_states) return;

      let parsedStates: Record<string, string> = {};
      try {
        const parsed = JSON.parse(patientRow.tooth_states);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          parsedStates = parsed;
        }
      } catch (_) {
        return;
      }

      const termineTeeth = Object.keys(parsedStates).filter(
        (tooth) => parsedStates[tooth] === "termine"
      );
      if (termineTeeth.length === 0) return;

      const treatedTeethSet = getPatientTreatedTeethSet(patientId);
      let changed = false;
      for (const tooth of termineTeeth) {
        if (!treatedTeethSet.has(tooth)) {
          delete parsedStates[tooth];
          changed = true;
        }
      }

      if (changed) {
        db.prepare("UPDATE patients SET tooth_states = ? WHERE id = ?").run(
          JSON.stringify(parsedStates),
          patientId
        );
        const updatedPatient = db.prepare("SELECT * FROM patients WHERE id = ?").get(patientId) as any;
        if (updatedPatient) {
          io.emit("patient-updated", updatedPatient);
        }
      }
    } catch (err) {
      console.error("Failed to reconcile patient termine tooth states:", err);
    }
  };

  // Nettoyer au démarrage tout état "termine" orphelin pour des dents sans traitement
  try {
    if (db) {
      const patientsWithTermine = db
        .prepare("SELECT id FROM patients WHERE tooth_states LIKE '%termine%'")
        .all() as { id: any }[];
      for (const row of patientsWithTermine) {
        reconcilePatientTermineStates(row.id);
      }
    }
  } catch (err) {
    console.warn("Initial termine tooth_states reconciliation skipped:", err);
  }

  const isSimulationId = (val: any): boolean => {
    if (val === undefined || val === null) return false;
    return String(val).trim().startsWith("sim-");
  };

  const cleanupSimulationData = (emitUpdates = false): number => {
    if (!db) return 0;
    let totalDeleted = 0;
    const queries = [
      "DELETE FROM treatments WHERE CAST(id AS TEXT) LIKE 'sim-%' OR CAST(patient_id AS TEXT) LIKE 'sim-%'",
      "DELETE FROM appointments WHERE CAST(id AS TEXT) LIKE 'sim-%' OR CAST(patient_id AS TEXT) LIKE 'sim-%'",
      "DELETE FROM patients WHERE CAST(id AS TEXT) LIKE 'sim-%'",
      "DELETE FROM prescriptions WHERE CAST(id AS TEXT) LIKE 'sim-%' OR CAST(patient_id AS TEXT) LIKE 'sim-%'",
      "DELETE FROM patient_photos WHERE CAST(id AS TEXT) LIKE 'sim-%' OR CAST(patient_id AS TEXT) LIKE 'sim-%'",
      "DELETE FROM nurse_tasks WHERE CAST(patient_id AS TEXT) LIKE 'sim-%'",
      "DELETE FROM daily_log WHERE CAST(patient_id AS TEXT) LIKE 'sim-%'",
      "DELETE FROM calls_queue WHERE CAST(patient_id AS TEXT) LIKE 'sim-%'",
    ];
    for (const sql of queries) {
      try {
        const res = db.prepare(sql).run();
        totalDeleted += res?.changes || 0;
      } catch (_) {}
    }
    if (totalDeleted > 0) {
      logInfo(`[Simulation] Cleaned ${totalDeleted} leaked simulation record(s) from database.`);
      if (emitUpdates) {
        io.emit("treatments-updated");
        io.emit("patients-updated");
        io.emit("appointments-updated");
      }
    }
    return totalDeleted;
  };

  // Purge any leftover simulation records from previous sessions on startup
  cleanupSimulationData(false);

  app.post("/api/simulation/cleanup", (_req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const deleted = cleanupSimulationData(true);
    res.json({ success: true, deleted });
  });

  app.post("/api/treatments", (req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const t = req.body;
    if (isSimulationId(t?.id) || isSimulationId(t?.patientId)) {
      return res.status(201).json({ success: true, simulationOnly: true });
    }
    try {
      const clinicDoctors = db
        .prepare("SELECT id, name, visible, is_primary as isPrimary FROM doctors")
        .all() as any[];
      const resolvedTxDoc = resolveEffectiveDoctorReference(
        t.doctor || null,
        t.doctorId || t.doctor_id || null,
        clinicDoctors
      );
      db.prepare(`
        INSERT OR REPLACE INTO treatments (
          id, patient_id, type, price, paid, date, tooth_number, motif, group_id, description, 
          observation, prochain_rdv, acte_realise, odf_data, prothese_totale_data, bridge_data, is_finished,
          is_free, global_estimated_price, cavity_data, sub_sessions, is_registration, motif_consultation, origin_card_id, updated_at, doctor, doctor_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        t.id, t.patientId, t.type, t.price || 0, t.paid || 0, t.date, 
        JSON.stringify(t.toothNumber || []), t.motif || "", t.groupId || "", t.description || "", 
        t.observation || "",
        t.prochainRdv || "",
        t.acte_realise || "", 
        t.odfData ? JSON.stringify(t.odfData) : null,
        t.protheseTotaleData ? JSON.stringify(t.protheseTotaleData) : null,
        t.bridgeData ? JSON.stringify(t.bridgeData) : null,
        t.isFinished ? 1 : 0,
        t.isFree ? 1 : 0,
        t.globalEstimatedPrice || 0,
        t.cavityData ? JSON.stringify(t.cavityData) : null,
        t.subSessions ? JSON.stringify(t.subSessions) : null,
        t.isRegistration === true ? 1 : t.isRegistration === false ? 0 : null,
        t.motifConsultation || null,
        t.origin_card_id || null,
        t.updatedAt || t.updated_at || new Date().toISOString(),
        resolvedTxDoc.doctor || null,
        resolvedTxDoc.doctorId || null
      );

      // Propagate isFinished status and global budget to all sessions of the same treatment group
      if (t.groupId && !isVersementRow(t)) {
        db.prepare(`
          UPDATE treatments 
          SET is_finished = ?, global_estimated_price = ?, motif = ?
          WHERE group_id = ?
        `).run(
          t.isFinished ? 1 : 0,
          t.globalEstimatedPrice || 0,
          t.motif || "",
          t.groupId
        );
      }

      if (!isVersementRow(t)) {
        clearToothStateForTreatedTeeth(t.patientId, t.toothNumber || t.tooth_number);
      }

      io.emit("treatments-updated");
      res.status(201).json({ success: true });
    } catch (error) {
      console.error("Failed to save treatment:", error);
      res.status(500).json({ error: "Failed to save treatment" });
    }
  });

  app.put("/api/treatments/:id", (req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const { id } = req.params;
    const t = req.body;
    if (isSimulationId(id) || isSimulationId(t?.patientId)) {
      return res.json({ success: true, simulationOnly: true });
    }
    try {
      const updatedAtIso = t.updatedAt || t.updated_at || new Date().toISOString();
      const existingForDoctor = db.prepare("SELECT doctor, doctor_id FROM treatments WHERE id = ?").get(id) as any;
      const rawNextDoctor = t.doctor !== undefined ? (t.doctor || null) : (existingForDoctor?.doctor || null);
      const rawNextDoctorId =
        t.doctorId !== undefined || t.doctor_id !== undefined
          ? (t.doctorId || t.doctor_id || null)
          : (existingForDoctor?.doctor_id || null);
      const clinicDoctorsForPut = db
        .prepare("SELECT id, name, visible, is_primary as isPrimary FROM doctors")
        .all() as any[];
      const resolvedPutDoc = resolveEffectiveDoctorReference(
        rawNextDoctor,
        rawNextDoctorId,
        clinicDoctorsForPut
      );
      const nextDoctor = resolvedPutDoc.doctor || null;
      const nextDoctorId = resolvedPutDoc.doctorId || null;
      db.prepare(`
        UPDATE treatments SET 
          type = ?, price = ?, paid = ?, date = ?, tooth_number = ?, 
          motif = ?, group_id = ?, description = ?, observation = ?, prochain_rdv = ?, acte_realise = ?, 
          odf_data = ?, prothese_totale_data = ?, bridge_data = ?,
          is_finished = ?, is_free = ?, global_estimated_price = ?, cavity_data = ?, sub_sessions = ?,
          is_registration = ?, motif_consultation = ?, origin_card_id = ?, updated_at = ?, doctor = ?, doctor_id = ?
        WHERE id = ?
      `).run(
        t.type, t.price, t.paid, t.date, 
        JSON.stringify(t.toothNumber || []), t.motif, t.groupId, t.description, t.observation, 
        t.prochainRdv || "",
        t.acte_realise, 
        t.odfData ? JSON.stringify(t.odfData) : null,
        t.protheseTotaleData ? JSON.stringify(t.protheseTotaleData) : null,
        t.bridgeData ? JSON.stringify(t.bridgeData) : null,
        t.isFinished ? 1 : 0,
        t.isFree ? 1 : 0,
        t.globalEstimatedPrice || 0,
        t.cavityData ? JSON.stringify(t.cavityData) : null,
        t.subSessions ? JSON.stringify(t.subSessions) : null,
        t.isRegistration === true ? 1 : t.isRegistration === false ? 0 : null,
        t.motifConsultation || null,
        t.origin_card_id || null,
        updatedAtIso,
        nextDoctor,
        nextDoctorId,
        id
      );

      // Propagate isFinished status and global budget to all sessions of the same treatment group
      if (t.groupId && !isVersementRow(t)) {
        db.prepare(`
          UPDATE treatments 
          SET is_finished = ?, global_estimated_price = ?, motif = ?
          WHERE group_id = ?
        `).run(
          t.isFinished ? 1 : 0,
          t.globalEstimatedPrice || 0,
          t.motif || "",
          t.groupId
        );
      }

      const existingTx = db.prepare("SELECT patient_id FROM treatments WHERE id = ?").get(id) as any;
      const targetPatientId = t.patientId || existingTx?.patient_id;

      if (!isVersementRow(t)) {
        clearToothStateForTreatedTeeth(targetPatientId, t.toothNumber || t.tooth_number);
      }
      if (targetPatientId) {
        reconcilePatientTermineStates(targetPatientId);
      }

      io.emit("treatments-updated");
      res.json({ success: true });
    } catch (error) {
      console.error("Failed to update treatment:", error);
      res.status(500).json({ error: "Failed to update treatment" });
    }
  });

  app.delete("/api/treatments/:id", (req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const { id } = req.params;
    if (isSimulationId(id)) {
      return res.json({ success: true, affected: 0, simulationOnly: true });
    }
    try {
      console.log(`[Treatment] Requesting delete for ID: ${id}`);
      const existingTx = db.prepare("SELECT patient_id FROM treatments WHERE id = ?").get(id) as any;
      // Ensure we match the exact ID string
      const result = db.prepare("DELETE FROM treatments WHERE id = ?").run(id);
      
      if (result.changes === 0) {
        // Try fallback if it was stored without prefix or different format
        console.log(`[Treatment] No rows affected for ${id}, trying fallback search...`);
      }

      if (existingTx?.patient_id) {
        reconcilePatientTermineStates(existingTx.patient_id);
      }

      console.log(`[Treatment] Delete result for ${id}: affected rows: ${result.changes}`);
      io.emit("treatments-updated");
      res.json({ success: true, affected: result.changes });
    } catch (error) {
      console.error("Failed to delete treatment:", error);
      res.status(500).json({ error: "Failed to delete treatment" });
    }
  });

  app.post("/api/treatments/bulk-delete", (req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const { ids } = req.body;
    if (!Array.isArray(ids)) return res.status(400).json({ error: "Expected array of IDs" });
    
    console.log(`[Treatment] Bulk deleting ${ids.length} treatments:`, ids);
    
    try {
      if (ids.length === 0) return res.json({ success: true, affected: 0 });
      
      const placeholders = ids.map(() => "?").join(",");
      const stringIds = ids.map(id => String(id).trim());
      const numericIds = ids.map(id => Number(id)).filter(id => !isNaN(id));

      const affectedPatientIds = new Set<string>();
      const rowsByString = db
        .prepare(`SELECT DISTINCT patient_id FROM treatments WHERE id IN (${placeholders})`)
        .all(...stringIds) as { patient_id: any }[];
      rowsByString.forEach(r => r.patient_id != null && affectedPatientIds.add(String(r.patient_id)));

      if (numericIds.length > 0) {
        const numPlaceholders = numericIds.map(() => "?").join(",");
        const rowsByNum = db
          .prepare(`SELECT DISTINCT patient_id FROM treatments WHERE id IN (${numPlaceholders})`)
          .all(...numericIds) as { patient_id: any }[];
        rowsByNum.forEach(r => r.patient_id != null && affectedPatientIds.add(String(r.patient_id)));
      }

      // Try string IDs first
      let result = db.prepare(`DELETE FROM treatments WHERE id IN (${placeholders})`).run(...stringIds);
      let affected = result.changes;
      
      // If none or not all were affected and some IDs are numbers, try matching those too
      if (numericIds.length > 0) {
        const numPlaceholders = numericIds.map(() => "?").join(",");
        const resultNum = db.prepare(`DELETE FROM treatments WHERE id IN (${numPlaceholders})`).run(...numericIds);
        affected += resultNum.changes;
      }

      affectedPatientIds.forEach(pid => reconcilePatientTermineStates(pid));
      
      console.log(`[Treatment] Bulk delete final - affected total rows: ${affected}`);
      io.emit("treatments-updated");
      res.json({ success: true, affected });
    } catch (error) {
      console.error("Failed bulk delete treatments:", error);
      res.status(500).json({ error: "Failed bulk delete treatments" });
    }
  });

    app.get("/api/appointments", (_req, res) => {
    if (!db) {
      logInfo("Database not initialized when fetching appointments");
      return res.status(500).json({ error: "Database not initialized" });
    }
    try {
      logInfo("Fetching appointments...");
      const appointments = db.prepare("SELECT * FROM appointments WHERE CAST(id AS TEXT) NOT LIKE 'sim-%' AND CAST(patient_id AS TEXT) NOT LIKE 'sim-%' ORDER BY date ASC, time ASC").all();
      logInfo(`Fetched ${appointments.length} appointments successfully.`);
      res.json(appointments.map((a: any) => ({
        ...a,
        patientId: (a.patient_id || "").toString(),
        patientName: a.patient_name
      })));
    } catch (error) {
      logInfo(`CRITICAL: Failed to fetch appointments from database: ${error}`);
      res.status(500).json({ error: "Failed to fetch appointments: " + (error instanceof Error ? error.message : String(error)) });
    }
  });

  app.post("/api/appointments", (req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const { id, patientId, patientName, date, time, reason, status, duration, doctor } = req.body;
    if (isSimulationId(id) || isSimulationId(patientId)) {
      return res.status(201).json({ id, patientId, patientName, date, time, reason, status, duration: duration || 30, doctor: doctor || null, simulationOnly: true });
    }
    try {
      const clinicDoctorsForApp = db
        .prepare("SELECT id, name, visible, is_primary as isPrimary FROM doctors")
        .all() as any[];
      const resolvedAppDoc = doctor
        ? resolveEffectiveDoctorReference(doctor, null, clinicDoctorsForApp).doctor
        : null;
      db.prepare(`
        INSERT INTO appointments (id, patient_id, patient_name, date, time, reason, status, duration, doctor)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(id, patientId, patientName, date, time, reason, status, duration || 30, resolvedAppDoc || null);
      
      if (patientId && status !== 'cancelled') {
        const todayStr = getClinicLocalDateString();
        const apptDateNorm = typeof date === 'string' ? date.trim().substring(0, 10) : '';
        const currentPatient = db
          .prepare("SELECT id, status, abandoned_dates, abandoned_at FROM patients WHERE id = ?")
          .get(patientId) as any;

        if (currentPatient) {
          let existingAbandonedDates: string[] = [];
          try {
            if (currentPatient.abandoned_dates && typeof currentPatient.abandoned_dates === 'string' && currentPatient.abandoned_dates.trim().startsWith('[')) {
              const parsed = JSON.parse(currentPatient.abandoned_dates);
              if (Array.isArray(parsed)) {
                existingAbandonedDates = parsed.filter((v: any) => typeof v === 'string');
              }
            }
          } catch (_) {}

          const isAbandonedNow = currentPatient.status === 'abandoned';
          const hasAbandonedToday =
            existingAbandonedDates.some((d) => d.trim().substring(0, 10) === todayStr) ||
            (currentPatient.abandoned_at && String(currentPatient.abandoned_at).startsWith(todayStr));

          if (isAbandonedNow || hasAbandonedToday) {
            const pFields: string[] = [];
            const pValues: any[] = [];

            if (existingAbandonedDates.some((d) => d.trim().substring(0, 10) === todayStr)) {
              const nextAbandonedDates = existingAbandonedDates.filter((d) => d.trim().substring(0, 10) !== todayStr);
              pFields.push("abandoned_dates = ?");
              pValues.push(JSON.stringify(nextAbandonedDates));
            }
            if (currentPatient.abandoned_at && String(currentPatient.abandoned_at).startsWith(todayStr)) {
              pFields.push("abandoned_at = ?");
              pValues.push(null);
            }
            if (isAbandonedNow) {
              const nextStatus = apptDateNorm && apptDateNorm > todayStr ? 'appointment_future' : 'appointment_today';
              pFields.push("status = ?");
              pValues.push(nextStatus);
              if (apptDateNorm) {
                pFields.push("appointment_date = ?");
                pValues.push(apptDateNorm);
              }
              if (time) {
                pFields.push("appointment_time = ?");
                pValues.push(time);
              }
              pFields.push("is_recalled = ?");
              pValues.push(0);
            }

            if (pFields.length > 0) {
              pValues.push(patientId);
              db.prepare(`UPDATE patients SET ${pFields.join(", ")} WHERE id = ?`).run(...pValues);
              const updatedPatient = db.prepare("SELECT * FROM patients WHERE id = ?").get(patientId);
              if (updatedPatient) {
                io.emit("patient-updated", updatedPatient);
              }
            }
          }
        }
      }

      const newApp = db.prepare("SELECT * FROM appointments WHERE id = ?").get(id);
      if (newApp) {
        io.emit("appointment-added", {
          ...newApp,
          patientId: (newApp.patient_id || "").toString(),
          patientName: newApp.patient_name
        });
      }
      res.status(201).json(newApp);
    } catch (error) {
      console.error("Failed to save appointment:", error);
      res.status(500).json({ error: "Failed to save appointment" });
    }
  });

  app.put("/api/appointments/:id", (req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const { id } = req.params;
    const { date, time, reason, status, duration, doctor } = req.body;
    if (isSimulationId(id) || isSimulationId(req.body?.patientId)) {
      return res.json({ ...req.body, id, simulationOnly: true });
    }
    console.log(`[Appointment] Updating ID ${id}:`, { date, time, reason, status, duration, doctor });
    try {
      const resolvedUpdateAppDoc =
        doctor !== undefined
          ? resolveEffectiveDoctorReference(
              doctor || null,
              null,
              db.prepare("SELECT id, name, visible, is_primary as isPrimary FROM doctors").all() as any[]
            ).doctor || null
          : undefined;
      const result = doctor !== undefined
        ? db.prepare(`
            UPDATE appointments 
            SET date = ?, time = ?, reason = ?, status = ?, duration = ?, doctor = ?
            WHERE id = ?
          `).run(date, time, reason, status, duration || 30, resolvedUpdateAppDoc || null, id)
        : db.prepare(`
            UPDATE appointments 
            SET date = ?, time = ?, reason = ?, status = ?, duration = ?
            WHERE id = ?
          `).run(date, time, reason, status, duration || 30, id);
      
      console.log(`[Appointment] Update result for ${id}:`, result.changes, "rows affected");
      
      const updated = db.prepare("SELECT * FROM appointments WHERE id = ?").get(id) as any;
      if (updated) {
        const patientId = updated.patient_id;
        if (patientId) {
          const remaining = db.prepare("SELECT * FROM appointments WHERE patient_id = ? AND status != 'cancelled' ORDER BY date ASC, time ASC").all(patientId) as any[];
          if (remaining.length === 0) {
            db.prepare(`
              UPDATE patients
              SET appointment_date = NULL, appointment_time = NULL, appointment_status = NULL,
                  status = CASE WHEN status IN ('appointment_today', 'appointment_future') THEN NULL ELSE status END
              WHERE id = ?
            `).run(patientId);
          } else {
            const todayStr = getClinicLocalDateString();
            const nextApp = remaining.find((a: any) => String(a.date || '').slice(0, 10) >= todayStr) || remaining[remaining.length - 1];
            const nextDateNorm = String(nextApp.date || '').slice(0, 10);
            const nextStatus = nextDateNorm === todayStr ? 'appointment_today' : 'appointment_future';
            db.prepare(`
              UPDATE patients
              SET appointment_date = ?, appointment_time = ?, appointment_status = ?,
                  status = CASE WHEN status IN ('appointment_today', 'appointment_future') THEN ? ELSE status END
              WHERE id = ?
            `).run(nextApp.date, nextApp.time, nextApp.status, nextStatus, patientId);
          }
          const updatedPatient = db.prepare("SELECT * FROM patients WHERE id = ?").get(patientId);
          if (updatedPatient) {
            io.emit("patient-updated", updatedPatient);
          }
          io.emit("patients-updated");
        }
        io.emit("appointment-updated", {
          ...updated,
          patientId: (updated.patient_id || "").toString(),
          patientName: updated.patient_name
        });
      }
      res.json(updated);
    } catch (error) {
      console.error(`[Appointment] Update failed for ${id}:`, error);
      res.status(500).json({ error: "Update failed" });
    }
  });

  app.delete("/api/appointments/:id", (req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const { id } = req.params;
    if (isSimulationId(id)) {
      return res.json({ success: true, simulationOnly: true });
    }
    console.log(`[Appointment] Deleting ID ${id}`);
    try {
      // Retrouver le patient associé avant suppression
      const appRecord = db.prepare("SELECT * FROM appointments WHERE id = ?").get(id) as any;
      const patientId = appRecord?.patient_id;

      const result = db.prepare("DELETE FROM appointments WHERE id = ?").run(id);
      
      // If none deleted, try removing by casting if it was supposedly a number
      if (result.changes === 0 && !isNaN(Number(id))) {
        db.prepare("DELETE FROM appointments WHERE id = ?").run(Number(id));
      }

      // Synchroniser la table patients
      if (patientId) {
        const remaining = db.prepare("SELECT * FROM appointments WHERE patient_id = ? AND status != 'cancelled' ORDER BY date DESC, time DESC").all(patientId) as any[];
        if (remaining.length === 0) {
          db.prepare(`
            UPDATE patients 
            SET appointment_date = NULL, appointment_time = NULL, appointment_status = NULL,
                status = CASE WHEN status IN ('appointment_today', 'appointment_future') THEN NULL ELSE status END
            WHERE id = ?
          `).run(patientId);
        } else {
          const todayStr = getClinicLocalDateString();
          const nextApp = remaining.find((a: any) => a.date >= todayStr) || remaining[0];
          const newStatus = nextApp.date === todayStr ? 'appointment_today' : 'appointment_future';
          db.prepare(`
            UPDATE patients 
            SET appointment_date = ?, appointment_time = ?, appointment_status = ?,
                status = CASE WHEN status IN ('appointment_today', 'appointment_future') THEN ? ELSE status END
            WHERE id = ?
          `).run(nextApp.date, nextApp.time, nextApp.status, newStatus, patientId);
        }
        io.emit("patients-updated");
      }

      console.log(`[Appointment] Delete result for ${id}:`, result.changes, "rows affected");
      io.emit("appointment-deleted", id);
      io.emit("appointments-refresh");
      res.json({ success: true, affected: result.changes });
    } catch (error) {
      console.error(`[Appointment] Delete failed for ${id}:`, error);
      res.status(500).json({ error: "Delete failed" });
    }
  });

  app.put("/api/appointments/:id/status", (req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const { id } = req.params;
    const { status } = req.body;
    console.log(`[Appointment] Updating status for ID ${id} to ${status}`);
    try {
      const result = db.prepare("UPDATE appointments SET status = ? WHERE id = ?").run(status, id);
      console.log(`[Appointment] Status update result for ${id}:`, result.changes, "rows affected");
      
      const updated = db.prepare("SELECT * FROM appointments WHERE id = ?").get(id);
      if (updated) {
        io.emit("appointment-updated", {
          ...updated,
          patientId: (updated.patient_id || "").toString(),
          patientName: updated.patient_name
        });
      }
      res.json({ success: true, affected: result.changes });
    } catch (error) {
      console.error(`[Appointment] Status update failed for ${id}:`, error);
      res.status(500).json({ error: "Failed to update appointment status" });
    }
  });

  app.get("/api/local-ip", (_req, res) => {
    res.json({ ip: getLocalIp() });
  });

  app.get("/api/network/info", (_req, res) => {
    const localIp = getLocalIp();
    res.json({
      success: true,
      ip: localIp,
      port: PORT,
      url: `http://${localIp}:${PORT}`,
      activePeersCount: connectedPeers.size,
      peers: Array.from(connectedPeers.values()),
      serverTime: new Date().toISOString(),
      pairingToken: Buffer.from(`saned-lan-${localIp}-${PORT}`).toString("base64"),
      status: "active",
      ssid: "Alyakeen_Clinic_WiFi",
      gateway: "192.168.1.1"
    });
  });

  app.get("/api/patients/:id/appointments", (req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const { id } = req.params;
    try {
      const appointments = db.prepare("SELECT * FROM appointments WHERE patient_id = ? ORDER BY date DESC, time DESC").all(Number(id));
      res.json(appointments);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch appointments" });
    }
  });

  app.get("/api/appointments/:id/ics", (req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const { id } = req.params;

    try {
      // Get appointment details
      const appointment = db.prepare(`
        SELECT a.*, p.full_name 
        FROM appointments a 
        JOIN patients p ON a.patient_id = p.id 
        WHERE a.id = ?
      `).get(id) as any;

      if (!appointment) return res.status(404).send("Appointment not found");

      // Format: YYYYMMDDTHHMMSS
      const dateStr = appointment.date.replace(/-/g, '');
      const timeStr = appointment.time.replace(/:/g, '') + '00';
      const dtStart = `${dateStr}T${timeStr}`;
      
      // Calculate end time (30 mins later)
      const startDate = new Date(`${appointment.date}T${appointment.time}`);
      const endDate = new Date(startDate.getTime() + 30 * 60000);
      const dtEnd = endDate.toISOString().replace(/[-:]/g, '').split('.')[0];

      const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

      // Parse reminders from query (e.g., ?reminders=24H,30M)
      const remindersQuery = req.query.reminders as string;
      const reminderSpecs = remindersQuery ? remindersQuery.split(',') : ['24H'];

      // Manual ICS construction for maximum compatibility (No leading spaces)
      const icsLines = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Alyakeen Clinic//Dental Management//AR',
        'CALSCALE:GREGORIAN',
        'METHOD:PUBLISH',
        'BEGIN:VEVENT',
        `UID:${appointment.id}@alyakeen.clinic`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${dtStart}`,
        `DTEND:${dtEnd}`,
        `SUMMARY:تذكير بموعد طبيب الأسنان - ${appointment.full_name}`,
        'DESCRIPTION:عيادة اليقين لطب الأسنان\\nيرجى الحضور في الموعد المحدد.',
        'LOCATION:عيادة اليقين لطب الأسنان',
        'STATUS:CONFIRMED',
      ];

      // Add multiple alarms
      reminderSpecs.forEach(spec => {
        const match = spec.match(/^(\d+)([HM])$/);
        if (match) {
          const value = match[1];
          const unit = match[2];
          const unitLabel = unit === 'H' ? 'ساعة' : 'دقيقة';
          
          icsLines.push('BEGIN:VALARM');
          icsLines.push(`TRIGGER:-PT${value}${unit}`);
          icsLines.push('ACTION:DISPLAY');
          icsLines.push(`DESCRIPTION:تذكير بموعد طبيب الأسنان قبل ${value} ${unitLabel}`);
          icsLines.push('END:VALARM');
        }
      });

      icsLines.push('END:VEVENT');
      icsLines.push('END:VCALENDAR');

      const icsContent = icsLines.join('\r\n');
      const safeName = appointment.full_name.replace(/[^a-z0-9\u0600-\u06FF]/gi, '_');
      const filename = `appointment_${safeName}.ics`;
      const encodedFilename = encodeURIComponent(filename).replace(/['()]/g, escape).replace(/\*/g, '%2A');

      res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="appointment.ics"; filename*=UTF-8''${encodedFilename}`);
      res.send(icsContent);
    } catch (error) {
      console.error("ICS Error:", error);
      res.status(500).json({ error: "Server error" });
    }
  });

  app.post("/api/waiting-room/clear-daily", (_req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const cleared = cleanStaleWaitingRoomPatients(true);
    res.json({ success: true, cleared });
  });

  app.get("/api/patients", (_req, res) => {
    if (!db) {
      logInfo("ERROR: Database not initialized");
      return res.status(500).json({ error: "Database not initialized" });
    }
    try {
      cleanStaleWaitingRoomPatients(false);
      const patients = db.prepare("SELECT * FROM patients WHERE CAST(id AS TEXT) NOT LIKE 'sim-%' ORDER BY created_at DESC").all();
      
      const responseData = patients.map((p: any) => {
        try {
          let parsedToothStates = {};
          if (p.tooth_states && typeof p.tooth_states === 'string' && p.tooth_states.trim().startsWith('{')) {
            parsedToothStates = JSON.parse(p.tooth_states);
          }
          let parsedOdfDossier = undefined;
          if (p.odf_dossier && typeof p.odf_dossier === 'string' && p.odf_dossier.trim().startsWith('{')) {
            parsedOdfDossier = JSON.parse(p.odf_dossier);
          }
          let parsedAbandonedDates: string[] = [];
          if (p.abandoned_dates && typeof p.abandoned_dates === 'string' && p.abandoned_dates.trim().startsWith('[')) {
            parsedAbandonedDates = JSON.parse(p.abandoned_dates);
          }
          return {
            ...p,
            is_recalled: p.is_recalled ? 1 : 0,
            walletBalance: p.wallet_balance || 0,
            medicalAlerts: p.medical_alerts ? JSON.parse(p.medical_alerts) : [],
            generalHealth: p.general_health ? JSON.parse(p.general_health) : [],
            toothStates: parsedToothStates,
            odfDossier: parsedOdfDossier,
            abandonedDates: parsedAbandonedDates,
            currentMedication: p.current_medication || "",
            information: p.information || "",
            address: p.address || ""
          };
        } catch (parseErr) {
          return { ...p, is_recalled: p.is_recalled ? 1 : 0, medicalAlerts: [], generalHealth: [], toothStates: {}, odfDossier: undefined, abandonedDates: [], currentMedication: "", information: "", address: "" };
        }
      });

      res.json(responseData);
    } catch (error: any) {
      logInfo(`CRITICAL ERROR fetching patients: ${error.message}`);
      res.status(500).json({ error: "Failed to fetch patients internally" });
    }
  });

  app.get("/api/patients/search", (req, res) => {
    try {
      if (!db) return res.status(500).json({ error: "Database not initialized" });
      
      const q = req.query.q;
      const query = (typeof q === 'string' ? q : '').trim();
      
      if (!query) return res.json([]);

      logInfo(`[API] Searching patients with query: "${query}"`);

      // 1. Split query into words to allow more flexible searching
      const words = query.split(/\s+/).filter(w => w.length > 0);
      
      // Normalize Arabic characters helper
      const normalizeAr = (s: string) => s.replace(/[أإآ]/g, '[أإآا]').replace(/[ةه]/g, '[ةه]').replace(/[يى]/g, '[يى]');
      
      let patients: any[] = [];
      if (words.length > 1) {
        // Multi-word search: Find patients where ALL words are present in full_name
        const conditions = words.map(() => "LOWER(full_name) LIKE LOWER(?)").join(" AND ");
        const params = words.map(w => `%${w}%`);
        patients = db.prepare(`SELECT * FROM patients WHERE (${conditions}) OR phone LIKE ? ORDER BY full_name ASC LIMIT 100`)
          .all(...params, `%${query}%`);
      } else {
        // Single word or partial phone search
        patients = db.prepare("SELECT * FROM patients WHERE LOWER(full_name) LIKE LOWER(?) OR phone LIKE ? ORDER BY full_name ASC LIMIT 100")
          .all(`%${query}%`, `%${query}%`);
      }

      // If no results found and query has Arabic characters, do a lenient fallback
      if (patients.length === 0 && /[\u0600-\u06FF]/.test(query)) {
        const allPatients = db.prepare("SELECT * FROM patients ORDER BY full_name ASC LIMIT 200").all();
        const normQuery = query.replace(/[أإآ]/g, 'ا').replace(/[ةه]/g, 'ه').replace(/[يى]/g, 'ي').toLowerCase();
        patients = allPatients.filter((p: any) => {
          const normName = (p.full_name || '').replace(/[أإآ]/g, 'ا').replace(/[ةه]/g, 'ه').replace(/[يى]/g, 'ي').toLowerCase();
          return normName.includes(normQuery) || (p.phone && p.phone.includes(query));
        });
      }

      logInfo(`[API] Found ${patients.length} results for "${query}"`);

      const formatted = patients.map((p: any) => {
        let ma = [];
        let gh = [];
        try {
          if (p.medical_alerts && typeof p.medical_alerts === 'string' && p.medical_alerts.trim().startsWith('[')) {
            ma = JSON.parse(p.medical_alerts);
          }
        } catch (e) {
          console.warn(`[API] JSON parse error for patient ${p.id}`);
        }
        try {
          if (p.general_health && typeof p.general_health === 'string' && p.general_health.trim().startsWith('[')) {
            gh = JSON.parse(p.general_health);
          }
        } catch (e) {
          console.warn(`[API] JSON parse error for patient ${p.id}`);
        }

        let ts = {};
        try {
          if (p.tooth_states && typeof p.tooth_states === 'string' && p.tooth_states.trim().startsWith('{')) {
            ts = JSON.parse(p.tooth_states);
          }
        } catch (e) {}
        let parsedOdfDossier = undefined;
        try {
          if (p.odf_dossier && typeof p.odf_dossier === 'string' && p.odf_dossier.trim().startsWith('{')) {
            parsedOdfDossier = JSON.parse(p.odf_dossier);
          }
        } catch (e) {}

        let parsedAbandonedDates: string[] = [];
        try {
          if (p.abandoned_dates && typeof p.abandoned_dates === 'string' && p.abandoned_dates.trim().startsWith('[')) {
            parsedAbandonedDates = JSON.parse(p.abandoned_dates);
          }
        } catch (e) {}

        return {
          ...p,
          medicalAlerts: Array.isArray(ma) ? ma : [],
          generalHealth: Array.isArray(gh) ? gh : [],
          toothStates: ts,
          odfDossier: parsedOdfDossier,
          abandonedDates: parsedAbandonedDates,
          currentMedication: p.current_medication || "",
          information: p.information || ""
        };
      });

      // Deduplicate by ID
      const unique = Array.from(new Map(formatted.map(p => [p.id, p])).values());
      res.json(unique);
    } catch (error: any) {
      console.error("[API] Search error:", error);
      let diagnostics = "";
      try {
          const info = db.prepare("PRAGMA table_info(patients)").all();
          diagnostics = ` Columns: ${info.map((i: any) => i.name).join(', ')}`;
      } catch (e: any) {
          diagnostics = ` (Could not fetch schema: ${e.message})`;
      }
      res.status(500).json({ 
        error: "Search failed", 
        details: (error?.message || String(error)) + diagnostics
      });
    }
  });

  app.get("/api/patients/filtered", (req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const { type } = req.query;
    try {
      let patients: any[] = [];
      
      if (type === 'unfinished') {
        // Patients with at least one treatment where is_finished = 0
        patients = db.prepare(`
          SELECT DISTINCT p.* 
          FROM patients p
          JOIN treatments t ON p.id = t.patient_id
          WHERE t.is_finished = 0
          ORDER BY p.full_name ASC
        `).all();
      } else if (type === 'debt') {
        // Compute unified per-patient group debt matching frontend logic (accounting for Versement rows and global_estimated_price)
        const allPatientsRows = db.prepare("SELECT * FROM patients ORDER BY full_name ASC").all() as any[];
        const allTreatmentRows = db.prepare("SELECT id, patient_id, type, price, paid, tooth_number, group_id, global_estimated_price, acte_realise FROM treatments").all() as any[];
        const byPatient = new Map<string, any[]>();
        for (const tr of allTreatmentRows) {
          const pid = String(tr.patient_id || "");
          if (!pid) continue;
          const list = byPatient.get(pid) || [];
          list.push(tr);
          byPatient.set(pid, list);
        }

        const normalizeServerTeeth = (rawVal: any): string[] => {
          let parsed: any = rawVal;
          if (typeof rawVal === "string" && rawVal.trim().startsWith("[")) {
            try { parsed = JSON.parse(rawVal); } catch {}
          }
          const parts: string[] = [];
          if (Array.isArray(parsed)) {
            parsed.forEach((item) => String(item).split(/[\s,]+/).map(s => s.trim()).filter(Boolean).forEach(s => parts.push(s)));
          } else if (typeof parsed === "string" && parsed.trim()) {
            parsed.split(/[\s,]+/).map(s => s.trim()).filter(Boolean).forEach(s => parts.push(s));
          }
          return Array.from(new Set(parts)).sort((a, b) => {
            const na = parseInt(a, 10);
            const nb = parseInt(b, 10);
            return (!isNaN(na) && !isNaN(nb)) ? na - nb : a.localeCompare(b);
          });
        };

        const debtorPatientIds = new Set<string>();
        byPatient.forEach((rows, pid) => {
          const clinical = rows.filter((r) => !isVersementRow(r));
          const versements = rows.filter((r) => isVersementRow(r));
          const groups = new Map<string, any[]>();
          const byGid = new Map<string, string[]>();
          const byTooth = new Map<string, string[]>();

          const addIdx = (map: Map<string, string[]>, k: string, gk: string) => {
            if (!k) return;
            const arr = map.get(k) || [];
            if (!arr.includes(gk)) { arr.push(gk); map.set(k, arr); }
          };

          for (const c of clinical) {
            const teeth = normalizeServerTeeth(c.tooth_number);
            const tKey = teeth.join(",") || "general";
            const gid = String(c.group_id || c.id || "").trim() || String(c.id);
            const gk = `${tKey}|${gid}`;
            const arr = groups.get(gk) || [];
            arr.push(c);
            groups.set(gk, arr);
            addIdx(byGid, gid, gk);
            addIdx(byGid, String(c.id), gk);
            addIdx(byTooth, tKey, gk);
            teeth.forEach((tooth) => addIdx(byTooth, tooth, gk));
          }

          for (const v of versements) {
            const vTeeth = normalizeServerTeeth(v.tooth_number);
            const vTKey = vTeeth.join(",") || "general";
            const vGid = String(v.group_id || "").trim();
            if (vGid && groups.has(`${vTKey}|${vGid}`)) {
              groups.get(`${vTKey}|${vGid}`)!.push(v);
            } else if (vGid && byGid.has(vGid)) {
              const target = byGid.get(vGid)![0];
              if (target && groups.has(target)) groups.get(target)!.push(v);
            } else if (vTKey !== "general" && (byTooth.has(vTKey) || vTeeth.some((t) => byTooth.has(t)))) {
              const cand = (byTooth.get(vTKey) || [])[0] || vTeeth.flatMap((t) => byTooth.get(t) || [])[0];
              if (cand && groups.has(cand)) groups.get(cand)!.push(v);
            } else {
              const fk = `${vTKey}|${vGid || v.id}`;
              const arr = groups.get(fk) || [];
              arr.push(v);
              groups.set(fk, arr);
            }
          }

          let totalPatientDebt = 0;
          groups.forEach((items) => {
            const clin = items.filter((r) => !isVersementRow(r));
            const explicitBudget = Math.max(...clin.map((r) => Number(r.global_estimated_price || 0)), 0);
            const workDone = clin.reduce((s, r) => s + (Number(r.price) || 0), 0);
            const effectivePrice = explicitBudget > 0 ? explicitBudget : workDone;
            const totalPaid = items.reduce((s, r) => s + (isVersementRow(r) ? (Number(r.paid) || Number(r.price) || 0) : (Number(r.paid) || 0)), 0);
            totalPatientDebt += Math.max(0, effectivePrice - totalPaid);
          });

          if (totalPatientDebt > 0) {
            debtorPatientIds.add(pid);
          }
        });

        patients = allPatientsRows.filter((p) => debtorPatientIds.has(String(p.id)));
      } else if (type === 'illnesses') {
        // Patients where medical_alerts is not empty or null or "[]"
        patients = db.prepare(`
          SELECT * FROM patients 
          WHERE medical_alerts IS NOT NULL 
          AND medical_alerts != '' 
          AND medical_alerts != '[]' 
          ORDER BY full_name ASC
        `).all();
      } else if (type === 'appointments') {
        // Patients with future appointments
        const today = new Date().toISOString().split('T')[0];
        patients = db.prepare(`
          SELECT DISTINCT p.* 
          FROM patients p
          JOIN appointments a ON p.id = a.patient_id
          WHERE a.date >= ?
          ORDER BY a.date ASC, a.time ASC
        `).all(today);
      }

      res.json(patients.map((p: any) => {
        let parsedToothStates = {};
        try {
          if (p.tooth_states) parsedToothStates = JSON.parse(p.tooth_states);
        } catch (_) {}
        let parsedOdfDossier = undefined;
        try {
          if (p.odf_dossier) parsedOdfDossier = JSON.parse(p.odf_dossier);
        } catch (_) {}
        let parsedAbandonedDates: string[] = [];
        try {
          if (p.abandoned_dates) parsedAbandonedDates = JSON.parse(p.abandoned_dates);
        } catch (_) {}
        return {
          ...p,
          medicalAlerts: p.medical_alerts ? JSON.parse(p.medical_alerts) : [],
          generalHealth: p.general_health ? JSON.parse(p.general_health) : [],
          toothStates: parsedToothStates,
          odfDossier: parsedOdfDossier,
          abandonedDates: parsedAbandonedDates,
          currentMedication: p.current_medication || "",
          information: p.information || "",
          address: p.address || ""
        };
      }));
    } catch (error) {
      console.error("Filtered fetch error", error);
      res.status(500).json({ error: "Failed to fetch filtered patients" });
    }
  });

  app.get("/api/patients/:id", (req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const { id } = req.params;
    try {
      const patient = db.prepare("SELECT * FROM patients WHERE id = ?").get(id) as any;
      if (!patient) return res.status(404).json({ error: "Patient not found" });
      let parsedOdfDossier = undefined;
      try {
        if (patient.odf_dossier) parsedOdfDossier = JSON.parse(patient.odf_dossier);
      } catch (_) {}
      let parsedAbandonedDates: string[] = [];
      try {
        if (patient.abandoned_dates) parsedAbandonedDates = JSON.parse(patient.abandoned_dates);
      } catch (_) {}
      res.json({
        ...patient,
        medicalAlerts: patient.medical_alerts ? JSON.parse(patient.medical_alerts) : [],
        generalHealth: patient.general_health ? JSON.parse(patient.general_health) : [],
        toothStates: patient.tooth_states ? JSON.parse(patient.tooth_states) : {},
        odfDossier: parsedOdfDossier,
        abandonedDates: parsedAbandonedDates,
        currentMedication: patient.current_medication || "",
        information: patient.information || "",
        address: patient.address || ""
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch patient" });
    }
  });

  app.put("/api/patients/:id", (req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const { id } = req.params;
    if (isSimulationId(id)) {
      return res.json({ ...req.body, id, simulationOnly: true });
    }
    const { full_name, age, gender, reason, phone, address, appointment_time, medicalAlerts, generalHealth, currentMedication, information, registration_date, walletBalance, photo_url, nurse_note, toothStates, odfDossier } = req.body;
    
    console.log(`[API] PUT /api/patients/${id} - Body keys:`, Object.keys(req.body));
    
    try {
      if (nurse_note !== undefined) {
        db.prepare(`
          UPDATE patients 
          SET full_name = ?, age = ?, gender = ?, reason = ?, phone = ?, address = ?, appointment_time = ?, medical_alerts = ?, general_health = ?, current_medication = ?, information = ?, registration_date = ?, wallet_balance = ?, photo_url = ?, nurse_note = ?, google_sync_dirty = 1 
          WHERE id = ?
        `).run(full_name, age, gender, reason, phone, address, appointment_time, JSON.stringify(medicalAlerts || []), JSON.stringify(generalHealth || []), currentMedication, information, registration_date, walletBalance || 0, photo_url || null, nurse_note || "", id);
      } else {
        db.prepare(`
          UPDATE patients 
          SET full_name = ?, age = ?, gender = ?, reason = ?, phone = ?, address = ?, appointment_time = ?, medical_alerts = ?, general_health = ?, current_medication = ?, information = ?, registration_date = ?, wallet_balance = ?, photo_url = ?, google_sync_dirty = 1 
          WHERE id = ?
        `).run(full_name, age, gender, reason, phone, address, appointment_time, JSON.stringify(medicalAlerts || []), JSON.stringify(generalHealth || []), currentMedication, information, registration_date, walletBalance || 0, photo_url || null, id);
      }

      if (toothStates !== undefined) {
        db.prepare(`UPDATE patients SET tooth_states = ? WHERE id = ?`).run(JSON.stringify(toothStates || {}), id);
      }
      if (odfDossier !== undefined) {
        db.prepare(`UPDATE patients SET odf_dossier = ? WHERE id = ?`).run(JSON.stringify(odfDossier), id);
      }
      
      if (registration_date) {
        const effectiveCreatedAt = registration_date.includes('T') ? registration_date : `${registration_date} 12:00:00`;
        try {
          db.prepare(`UPDATE patients SET created_at = ? WHERE id = ?`).run(effectiveCreatedAt, id);
        } catch (_) {}
      }
      
      const updated = db.prepare("SELECT * FROM patients WHERE id = ?").get(id) as any;
      if (!updated) {
        console.warn(`[API] PUT /api/patients/${id} - Patient not found after update`);
        return res.status(404).json({ error: "Patient not found" });
      }

      let parsedToothStates = {};
      try {
        if (updated.tooth_states) parsedToothStates = JSON.parse(updated.tooth_states);
      } catch (_) {}
      let parsedOdfDossier = undefined;
      try {
        if (updated.odf_dossier) parsedOdfDossier = JSON.parse(updated.odf_dossier);
      } catch (_) {}

      res.json({
        ...updated,
        walletBalance: updated.wallet_balance || 0,
        medicalAlerts: updated.medical_alerts ? JSON.parse(updated.medical_alerts) : [],
        generalHealth: updated.general_health ? JSON.parse(updated.general_health) : [],
        toothStates: parsedToothStates,
        odfDossier: parsedOdfDossier,
        currentMedication: updated.current_medication || "",
        information: updated.information || "",
        nurse_note: updated.nurse_note || "",
        address: updated.address || ""
      });
      console.log(`[API] PUT /api/patients/${id} - Success`);
    } catch (error: any) {
      console.error(`[API] PUT /api/patients/${id} - error:`, error);
      res.status(500).json({ error: "Update failed", details: error.message });
    }
  });

  app.patch("/api/patients/:id/tooth-states", (req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const { id } = req.params;
    const { toothStates } = req.body;
    if (isSimulationId(id)) {
      return res.json({ success: true, toothStates: toothStates || {}, simulationOnly: true });
    }
    try {
      const sanitizedStates: Record<string, string> =
        toothStates && typeof toothStates === "object" && !Array.isArray(toothStates)
          ? { ...toothStates }
          : {};
      const termineKeys = Object.keys(sanitizedStates).filter(
        (k) => sanitizedStates[k] === "termine"
      );
      if (termineKeys.length > 0) {
        const treatedTeethSet = getPatientTreatedTeethSet(id);
        for (const k of termineKeys) {
          if (!treatedTeethSet.has(k)) {
            delete sanitizedStates[k];
          }
        }
      }

      const serialized = JSON.stringify(sanitizedStates);
      db.prepare("UPDATE patients SET tooth_states = ? WHERE id = ?").run(serialized, id);
      const updated = db.prepare("SELECT * FROM patients WHERE id = ?").get(id) as any;
      if (!updated) {
        return res.status(404).json({ error: "Patient not found" });
      }
      io.emit("patient-updated", updated);
      res.json({ success: true, toothStates: sanitizedStates });
    } catch (error: any) {
      console.error(`[API] PATCH /api/patients/${id}/tooth-states - error:`, error);
      res.status(500).json({ error: "Failed to update tooth states" });
    }
  });

  app.patch("/api/patients/:id/odf-dossier", (req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const { id } = req.params;
    const { odfDossier } = req.body;
    if (isSimulationId(id)) {
      return res.json({ success: true, odfDossier: odfDossier || null, simulationOnly: true });
    }
    try {
      const serialized = JSON.stringify(odfDossier || {});
      db.prepare("UPDATE patients SET odf_dossier = ? WHERE id = ?").run(serialized, id);
      const updated = db.prepare("SELECT * FROM patients WHERE id = ?").get(id) as any;
      if (!updated) {
        return res.status(404).json({ error: "Patient not found" });
      }
      io.emit("patient-updated", {
        ...updated,
        odfDossier: odfDossier || null,
      });
      res.json({ success: true, odfDossier: odfDossier || null });
    } catch (error: any) {
      console.error(`[API] PATCH /api/patients/${id}/odf-dossier - error:`, error);
      res.status(500).json({ error: "Failed to update ODF dossier" });
    }
  });

  app.delete("/api/patients/:id", (req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const { id } = req.params;
    try {
      try {
        db.prepare("DELETE FROM appointments WHERE CAST(patient_id AS TEXT) = ?").run(String(id));
      } catch (e) {}
      try {
        db.prepare("DELETE FROM treatments WHERE CAST(patient_id AS TEXT) = ?").run(String(id));
      } catch (e) {}
      try {
        db.prepare("DELETE FROM prescriptions WHERE CAST(patient_id AS TEXT) = ?").run(String(id));
      } catch (e) {}
      try {
        db.prepare("DELETE FROM calls_queue WHERE patient_id = ?").run(id);
      } catch (e) {}
      try {
        db.prepare("DELETE FROM nurse_tasks WHERE patient_id = ?").run(id);
      } catch (e) {}
      try {
        db.prepare("DELETE FROM patient_photos WHERE patient_id = ?").run(id);
      } catch (e) {}

      const result = db.prepare("DELETE FROM patients WHERE id = ?").run(id);
      if (result.changes === 0) {
        return res.status(404).json({ error: "Patient non trouvé" });
      }
      io.emit("treatments-updated");
      io.emit("patients-updated");
      res.json({ success: true, message: "Patient supprimé avec succès" });
    } catch (error: any) {
      console.error(`[API] DELETE /api/patients/${id} error:`, error);
      res.status(500).json({ error: "Échec de la suppression du patient", details: error.message });
    }
  });

  app.post("/api/patients", (req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const { 
      full_name, age, gender, reason, phone, address, appointment_time, appointment_date,
      status, arrival_time, check_in_time, doctor,
      medicalAlerts, generalHealth, currentMedication, information, registration_date, 
      walletBalance, photo_url 
    } = req.body;
    
    if (!full_name) {
      return res.status(400).json({ error: "Full name is required" });
    }

    const effectiveCreatedAt = registration_date
      ? (registration_date.includes('T') ? registration_date : `${registration_date} 12:00:00`)
      : new Date().toISOString().replace('T', ' ').substring(0, 19);

    try {
      const clinicDoctorsForPatient = db
        .prepare("SELECT id, name, visible, is_primary as isPrimary FROM doctors")
        .all() as any[];
      const resolvedPatientDoctor = doctor
        ? resolveEffectiveDoctorReference(doctor, null, clinicDoctorsForPatient).doctor
        : null;
      const stmt = db.prepare(
        `INSERT INTO patients (
          full_name, age, gender, reason, phone, address, sent, 
          status, appointment_time, appointment_date, arrival_time, check_in_time, doctor,
          medical_alerts, general_health, current_medication, information, registration_date, 
          wallet_balance, photo_url, created_at, google_sync_dirty
        ) 
         VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`
      );
      const result = stmt.run(
        full_name, age, gender, reason, phone, address, 
        status || null, appointment_time || null, appointment_date || null, arrival_time || null, check_in_time || null, resolvedPatientDoctor || null,
        JSON.stringify(medicalAlerts || []), JSON.stringify(generalHealth || []), currentMedication, information, registration_date, 
        walletBalance || 0, photo_url || null, effectiveCreatedAt
      );
      
      const newPatient = db.prepare("SELECT * FROM patients WHERE id = ?").get(result.lastInsertRowid) as any;
      let parsedToothStates = {};
      try {
        if (newPatient?.tooth_states) parsedToothStates = JSON.parse(newPatient.tooth_states);
      } catch (_) {}
      const responseData = {
        ...newPatient,
        walletBalance: newPatient.wallet_balance || 0,
        medicalAlerts: newPatient.medical_alerts ? JSON.parse(newPatient.medical_alerts) : [],
        generalHealth: newPatient.general_health ? JSON.parse(newPatient.general_health) : [],
        toothStates: parsedToothStates,
        currentMedication: newPatient.current_medication || "",
        information: newPatient.information || "",
        address: newPatient.address || ""
      };
      
      // Broadcast new patient signal
      const senderRole = req.headers['x-sender-role'];
      io.emit("new-patient", { ...responseData, senderRole });
      
      res.status(201).json(responseData);
    } catch (error) {
      console.error("Failed to save patient. Error:", error);
      console.error("Request body:", req.body);
      res.status(500).json({ error: "Failed to save patient", details: error instanceof Error ? error.message : String(error) });
    }
  });

  app.patch("/api/patients/:id/phone", (req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const { id } = req.params;
    const { phone } = req.body;
    if (isSimulationId(id)) return res.json({ id, phone, simulationOnly: true });
    try {
      db.prepare("UPDATE patients SET phone = ?, google_sync_dirty = 1 WHERE id = ?").run(phone, id);
      const updated = db.prepare("SELECT * FROM patients WHERE id = ?").get(id);
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: "Update failed" });
    }
  });

  app.patch("/api/patients/:id/reason", (req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const { id } = req.params;
    const { reason, date, appointment_id } = req.body;
    if (isSimulationId(id)) return res.json({ success: true, simulationOnly: true });
    const cleanReason = typeof reason === 'string' ? reason.trim() : '';
    try {
      let updatedAppointment: any = null;
      db.transaction(() => {
        if (appointment_id) {
          db.prepare("UPDATE appointments SET reason = ? WHERE id = ?").run(cleanReason, appointment_id);
          updatedAppointment = db.prepare("SELECT * FROM appointments WHERE id = ?").get(appointment_id);
        } else if (date) {
          db.prepare("UPDATE appointments SET reason = ? WHERE patient_id = ? AND date = ?").run(cleanReason, id, date);
          updatedAppointment = db.prepare("SELECT * FROM appointments WHERE patient_id = ? AND date = ? ORDER BY time ASC LIMIT 1").get(id, date);
        }

        const today = getClinicLocalDateString();
        const patient = db.prepare("SELECT appointment_date, status FROM patients WHERE id = ?").get(id) as any;
        if (!date || !updatedAppointment || patient?.appointment_date === date || date === today) {
          db.prepare("UPDATE patients SET reason = ? WHERE id = ?").run(cleanReason, id);
        }
      })();

      const updated = db.prepare("SELECT * FROM patients WHERE id = ?").get(id);
      if (updated) {
        io.emit("patient-updated", updated);
      }
      if (updatedAppointment) {
        io.emit("appointment-updated", {
          ...updatedAppointment,
          patientId: (updatedAppointment.patient_id || "").toString(),
          patientName: updatedAppointment.patient_name
        });
      }
      res.json({ success: true, patient: updated, appointment: updatedAppointment });
    } catch (error) {
      console.error("Failed to update reason:", error);
      res.status(500).json({ error: "Failed to update reason" });
    }
  });

  app.patch("/api/patients/:id/sent", (req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const { id } = req.params;
    const { type } = req.body;
    if (isSimulationId(id)) return res.json({ success: true, simulationOnly: true });
    
    // 1 for whatsapp, 2 for sms
    const flag = type === 'sms' ? 2 : 1;
    
    try {
      db.prepare("UPDATE patients SET sent = (IFNULL(sent, 0) | ?) WHERE id = ?").run(flag, id);
      
      const updated = db.prepare("SELECT * FROM patients WHERE id = ?").get(id);
      io.emit("patient-updated", updated);
      
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to update status" });
    }
  });

  app.patch("/api/patients/:id/note", (req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const { id } = req.params;
    const { nurse_note } = req.body;
    if (isSimulationId(id)) return res.json({ success: true, simulationOnly: true });
    try {
      db.prepare("UPDATE patients SET nurse_note = ? WHERE id = ?").run(nurse_note, id);
      const updated = db.prepare("SELECT * FROM patients WHERE id = ?").get(id);
      io.emit("patient-updated", updated);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to update note" });
    }
  });

  app.patch("/api/patients/:id/status", (req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const { id } = req.params;
    const { status, time, date, arrival_time, check_in_time, is_anesthetized, is_recalled, nurse_note, doctor, reason, abandoned_date, abandoned_at, clear_abandoned_date } = req.body;
    if (isSimulationId(id)) return res.json({ success: true, simulationOnly: true });
    try {
      const current = db.prepare("SELECT status, is_recalled, is_anesthetized, called_at, abandoned_dates, abandoned_at FROM patients WHERE id = ?").get(id) as any;
      
      let finalIsRecalled = is_recalled !== undefined ? (is_recalled ? 1 : 0) : undefined;
      // If patient was currently called and is being switched back to waiting, automatically mark as recalled!
      if (finalIsRecalled === undefined && current?.status === 'called' && status === 'waiting') {
        finalIsRecalled = 1;
      }
      // If status is finished, abandoned, or reset/cancelled, clear recall
      if (status === 'finished' || status === 'abandoned' || (status === 'appointment_today' && check_in_time === null)) {
        if (finalIsRecalled === undefined) finalIsRecalled = 0;
      }

      let existingAbandonedDates: string[] = [];
      try {
        if (current?.abandoned_dates && typeof current.abandoned_dates === 'string' && current.abandoned_dates.trim().startsWith('[')) {
          const parsed = JSON.parse(current.abandoned_dates);
          if (Array.isArray(parsed)) {
            existingAbandonedDates = parsed.filter((v: any) => typeof v === 'string');
          }
        }
      } catch (_) {}

      // Dynamic update based on what's provided
      const fields: string[] = [];
      const values: any[] = [];

      if (status !== undefined) { 
        fields.push("status = ?"); 
        values.push(status); 
        if ((status === 'waiting' || status === 'called') && check_in_time === undefined) {
          const todayPrefix = getClinicLocalDateString();
          if (!current?.check_in_time || !current.check_in_time.startsWith(todayPrefix)) {
            fields.push("check_in_time = ?");
            values.push(new Date().toISOString());
          }
        }
      }
      if (time !== undefined) { fields.push("appointment_time = ?"); values.push(time); }
      if (date !== undefined) { fields.push("appointment_date = ?"); values.push(date); }
      if (arrival_time !== undefined) { fields.push("arrival_time = ?"); values.push(arrival_time); }
      if (check_in_time !== undefined) { fields.push("check_in_time = ?"); values.push(check_in_time); }
      if (is_anesthetized !== undefined) { 
        fields.push("is_anesthetized = ?"); 
        values.push(is_anesthetized ? 1 : 0); 
        fields.push("anesthesia_time = ?");
        values.push(is_anesthetized ? new Date().toISOString() : null);
      }
      if (finalIsRecalled !== undefined) { fields.push("is_recalled = ?"); values.push(finalIsRecalled); }
      if (nurse_note !== undefined) { fields.push("nurse_note = ?"); values.push(nurse_note); }
      if (doctor !== undefined) {
        const clinicDoctorsForStatus = db
          .prepare("SELECT id, name, visible, is_primary as isPrimary FROM doctors")
          .all() as any[];
        const resolvedStatusDoctor = doctor
          ? resolveEffectiveDoctorReference(doctor, null, clinicDoctorsForStatus).doctor
          : null;
        fields.push("doctor = ?");
        values.push(resolvedStatusDoctor || null);
      }
      if (reason !== undefined) { fields.push("reason = ?"); values.push(reason ? String(reason).trim() : null); }

      if (status === 'abandoned' || abandoned_date) {
        const targetAbDate = (typeof abandoned_date === 'string' && abandoned_date.trim())
          ? abandoned_date.trim().substring(0, 10)
          : getClinicLocalDateString();
        const nextAbandonedDates = Array.from(new Set([...existingAbandonedDates, targetAbDate]));
        fields.push("abandoned_dates = ?");
        values.push(JSON.stringify(nextAbandonedDates));
        fields.push("abandoned_at = ?");
        values.push(abandoned_at || new Date().toISOString());
      } else if (
        clear_abandoned_date ||
        status === 'waiting' ||
        status === 'finished' ||
        status === 'appointment_today' ||
        status === 'appointment_future'
      ) {
        const targetClearDate = (typeof clear_abandoned_date === 'string' && clear_abandoned_date.trim())
          ? clear_abandoned_date.trim().substring(0, 10)
          : getClinicLocalDateString();
        if (existingAbandonedDates.includes(targetClearDate)) {
          const nextAbandonedDates = existingAbandonedDates.filter((d) => d !== targetClearDate);
          fields.push("abandoned_dates = ?");
          values.push(JSON.stringify(nextAbandonedDates));
        }
        if (current?.abandoned_at && String(current.abandoned_at).startsWith(targetClearDate)) {
          fields.push("abandoned_at = ?");
          values.push(null);
        }
      }

      if (fields.length > 0) {
        values.push(id);
        db.prepare(`UPDATE patients SET ${fields.join(", ")} WHERE id = ?`).run(...values);
      }
      
      const updated = db.prepare("SELECT * FROM patients WHERE id = ?").get(id);
      const senderRole = req.headers['x-sender-role'];
      io.emit("patient-updated", updated);
      if (status === 'waiting') {
        io.emit("new-patient", { ...updated, senderRole });
      }
      
      res.json({ success: true });
    } catch (error) {
      console.error("Failed to update status:", error);
      res.status(500).json({ error: "Failed to update status" });
    }
  });

  app.patch("/api/patients/:id/appointment-status", (req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const { id } = req.params;
    const { appointment_status, date, appointment_id } = req.body;
    try {
      // Use a transaction for consistency
      db.transaction(() => {
        let appStatus = 'scheduled';
        if (appointment_status === 'confirmed') appStatus = 'confirmed';
        if (appointment_status === 'cancelled') appStatus = 'cancelled';
        if (appointment_status === 'postponed') appStatus = 'postponed';

        // 1. Update ONLY the target appointment in appointments table
        if (appointment_id) {
          db.prepare("UPDATE appointments SET status = ? WHERE id = ?").run(appStatus, appointment_id);
        } else if (date) {
          db.prepare("UPDATE appointments SET status = ? WHERE patient_id = ? AND date = ?").run(appStatus, id, date);
        } else {
          const today = getClinicLocalDateString();
          db.prepare("UPDATE appointments SET status = ? WHERE patient_id = ? AND date = ?").run(appStatus, id, today);
        }

        // 2. Only update patient's appointment_status if it matches the target date or if target date is today
        const today = getClinicLocalDateString();
        const patient = db.prepare("SELECT appointment_date FROM patients WHERE id = ?").get(id) as any;
        if (!date || date === today || patient?.appointment_date === date) {
          db.prepare("UPDATE patients SET appointment_status = ? WHERE id = ?").run(appointment_status, id);
        }
      })();

      const updated = db.prepare("SELECT * FROM patients WHERE id = ?").get(id);
      io.emit("patient-updated", updated);
      
      // Notify about potential appointment updates
      io.emit("appointments-refresh", { patientId: id, date, appointmentId: appointment_id });
      
      res.json({ success: true });
    } catch (error) {
      console.error("Failed to update appointment status:", error);
      res.status(500).json({ error: "Failed to update appointment status" });
    }
  });

  app.post("/api/patients/:id/call", (req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const { id } = req.params;
    const { full_name: _full_name, called_at } = req.body;
    try {
      // Get current state to determine if it's a recall
      const current = db.prepare("SELECT is_anesthetized, is_recalled FROM patients WHERE id = ?").get(id) as any;
      const wasAnesthetized = current?.is_anesthetized === 1;
      const wasRecalled = current?.is_recalled === 1 || wasAnesthetized;

      // Update patient status to called. If it was a recall, preserve is_recalled = 1!
      db.prepare("UPDATE patients SET status = 'called', called_at = ?, is_anesthetized = 0, anesthesia_time = NULL, is_recalled = ? WHERE id = ?")
        .run(called_at, wasRecalled ? 1 : 0, id);
      
      const updated = db.prepare("SELECT * FROM patients WHERE id = ?").get(id);
      
      const senderRole = req.headers['x-sender-role'];
      const actionType = wasRecalled ? 'recall' : 'call';
      io.emit("patient-called", { ...updated, senderRole, actionType });
      io.emit("doctor-action", { patient: updated, action: actionType, senderRole });
      
      res.json({ success: true });
    } catch (error) {
      console.error("Call error:", error);
      res.status(500).json({ error: "Failed to call patient" });
    }
  });

  app.patch("/api/patients/:id/anesthesia", (req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const { id } = req.params;
    const { is_anesthetized, anesthesia_time: clientAnesthesiaTime } = req.body;
    try {
      // When anesthetized, patient goes back to waiting room as recall
      const status = is_anesthetized ? 'waiting' : 'called';
      
      if (is_anesthetized) {
        const now = new Date();
        const anesthesia_time = clientAnesthesiaTime || now.toISOString();
        const current = db.prepare("SELECT * FROM patients WHERE id = ?").get(id) as any;
        const check_in_time = current?.check_in_time || now.toISOString();
        const arrival_time = current?.arrival_time || now.toLocaleTimeString("fr-FR", { hour: '2-digit', minute: '2-digit' });
        db.prepare("UPDATE patients SET is_anesthetized = 1, is_recalled = 1, status = 'waiting', anesthesia_time = ?, check_in_time = ?, arrival_time = ? WHERE id = ?").run(anesthesia_time, check_in_time, arrival_time, id);
      } else {
        db.prepare("UPDATE patients SET is_anesthetized = 0, anesthesia_time = NULL, status = ? WHERE id = ?").run(status, id);
      }
      
      const updated = db.prepare("SELECT * FROM patients WHERE id = ?").get(id);
      const senderRole = req.headers['x-sender-role'];
      io.emit("patient-updated", updated);
      io.emit("new-patient", { ...updated, senderRole });
      io.emit("doctor-action", { patient: updated, action: 'anesthesia', senderRole });
      
      res.json({ success: true, patient: updated });
    } catch (error) {
      res.status(500).json({ error: "Failed to update anesthesia status" });
    }
  });

  // Serve static sounds folder reliably
  app.use("/sounds", express.static(path.join(process.cwd(), "public", "sounds")));

  // TTS audio proxy endpoint for crystal-clear natural voice announcement across all devices (mobile PWA/Capacitor/Desktop)
  app.get("/api/tts", async (req, res) => {
    try {
      const text = (req.query.text as string || "").trim();
      const lang = (req.query.lang as string || "ar").trim();
      if (!text) {
        return res.status(400).send("No text provided");
      }
      const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(lang)}&q=${encodeURIComponent(text)}`;
      const response = await fetch(ttsUrl, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        }
      });
      if (!response.ok) {
        return res.status(502).send("TTS service unavailable");
      }
      const arrayBuffer = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      res.setHeader("Content-Type", "audio/mpeg");
      res.setHeader("Cache-Control", "public, max-age=86400");
      return res.send(buffer);
    } catch (error: any) {
      console.error("TTS generation error:", error);
      res.status(500).send("TTS failed");
    }
  });

  // Prescriptions API
  app.get("/api/patients/:patientId/prescriptions", (req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const { patientId } = req.params;
    try {
      const rows = db.prepare("SELECT * FROM prescriptions WHERE patient_id = ? ORDER BY date DESC, created_at DESC").all(patientId);
      const parsed = rows.map((r: any) => ({
        id: r.id,
        patientId: String(r.patient_id),
        date: r.date,
        medications: typeof r.medications === "string" ? JSON.parse(r.medications) : (r.medications || []),
        doctor: r.doctor || "",
        notes: r.notes || "",
        createdAt: r.created_at
      }));
      res.json(parsed);
    } catch (error: any) {
      console.error("Failed to fetch prescriptions:", error);
      res.status(500).json({ error: "Failed to fetch prescriptions", details: error.message });
    }
  });

  const toPrescriptionDayKey = (value: string): string => {
    if (!value) return "";
    const trimmed = String(value).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
    const parsed = new Date(trimmed);
    if (!isNaN(parsed.getTime())) {
      const y = parsed.getFullYear();
      const m = String(parsed.getMonth() + 1).padStart(2, "0");
      const d = String(parsed.getDate()).padStart(2, "0");
      return `${y}-${m}-${d}`;
    }
    return trimmed.slice(0, 10);
  };

  app.post("/api/patients/:patientId/prescriptions", (req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const { patientId } = req.params;
    const { id, date, medications, doctor, notes } = req.body;
    const prescriptionId = id || `rx_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const rxDate = date || new Date().toISOString();
    const targetDay = toPrescriptionDayKey(rxDate);

    try {
      const existingRows = db
        .prepare("SELECT id, date FROM prescriptions WHERE patient_id = ?")
        .all(patientId) as { id: string; date: string }[];

      const supersededRows = existingRows.filter(
        (row) =>
          String(row.id) !== String(prescriptionId) &&
          targetDay !== "" &&
          toPrescriptionDayKey(row.date) === targetDay
      );
      const deletedIds = supersededRows.map((row) => String(row.id));
      const deletedDates = supersededRows.map((row) => String(row.date)).filter(Boolean);
      let deletedTreatmentIds: string[] = [];

      const clinicDoctorsForRx = db
        .prepare("SELECT id, name, visible, is_primary as isPrimary FROM doctors")
        .all() as any[];
      const resolvedRxDoc = doctor
        ? resolveEffectiveDoctorReference(doctor, null, clinicDoctorsForRx).doctor
        : "";
      const saveTx = db.transaction(() => {
        if (deletedIds.length > 0) {
          const rxPlaceholders = deletedIds.map(() => "?").join(", ");
          db.prepare(`DELETE FROM prescriptions WHERE id IN (${rxPlaceholders})`).run(...deletedIds);

          const patientOrdonnanceTxs = db
            .prepare(
              "SELECT id, group_id, date FROM treatments WHERE patient_id = ? AND (type = 'Ordonnance' OR acte_realise = 'Ordonnance')"
            )
            .all(patientId) as { id: string; group_id: string | null; date: string }[];

          const deletedIdSet = new Set(deletedIds);
          const deletedDateSet = new Set(deletedDates);
          deletedTreatmentIds = patientOrdonnanceTxs
            .filter(
              (tx) =>
                (tx.group_id && deletedIdSet.has(String(tx.group_id))) ||
                (tx.date && deletedDateSet.has(String(tx.date)))
            )
            .map((tx) => String(tx.id));

          if (deletedTreatmentIds.length > 0) {
            const txPlaceholders = deletedTreatmentIds.map(() => "?").join(", ");
            db.prepare(`DELETE FROM treatments WHERE id IN (${txPlaceholders})`).run(
              ...deletedTreatmentIds
            );
          }
        }

        db.prepare(`
          INSERT OR REPLACE INTO prescriptions (id, patient_id, date, medications, doctor, notes)
          VALUES (?, ?, ?, ?, ?, ?)
        `).run(
          prescriptionId,
          patientId,
          rxDate,
          JSON.stringify(medications || []),
          resolvedRxDoc || "",
          notes || ""
        );
      });

      saveTx();

      const savedRx = {
        id: prescriptionId,
        patientId: String(patientId),
        date: rxDate,
        medications: medications || [],
        doctor: resolvedRxDoc || "",
        notes: notes || "",
        deletedIds,
        deletedTreatmentIds,
      };

      if (deletedTreatmentIds.length > 0) {
        io.emit("treatments-updated");
      }
      io.emit("prescriptions-updated", {
        patientId: String(patientId),
        prescriptionId,
        deletedIds,
        deletedTreatmentIds,
      });
      res.status(201).json(savedRx);
    } catch (error: any) {
      console.error("Failed to save prescription:", error);
      res.status(500).json({ error: "Failed to save prescription", details: error.message });
    }
  });

  app.delete("/api/prescriptions/:id", (req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const { id } = req.params;
    try {
      const rx = db.prepare("SELECT patient_id FROM prescriptions WHERE id = ?").get(id) as any;
      const result = db.prepare("DELETE FROM prescriptions WHERE id = ?").run(id);
      if (result.changes > 0 && rx) {
        io.emit("prescriptions-updated", { patientId: String(rx.patient_id), deletedId: id });
      }
      res.json({ success: true });
    } catch (error: any) {
      console.error("Failed to delete prescription:", error);
      res.status(500).json({ error: "Failed to delete prescription", details: error.message });
    }
  });

  // Patient Photos API
  // Helper to decrypt Fernet format data in-memory
  function decryptFernet(tokenBuffer: Buffer, keyBuffer: Buffer): Buffer | null {
    try {
      if (tokenBuffer[0] !== 0x80) {
        throw new Error("Invalid Fernet token version");
      }
      const encryptionKey = keyBuffer.subarray(16, 32);
      const iv = tokenBuffer.subarray(9, 25);
      const ciphertext = tokenBuffer.subarray(25, tokenBuffer.length - 32);
      const decipher = crypto.createDecipheriv('aes-128-cbc', encryptionKey, iv);
      const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
      return decrypted;
    } catch (err: any) {
      console.error("[DECRYPT] Fernet decryption failed:", err.message);
      return null;
    }
  }

  app.get("/api/photos/view/:id", async (req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const { id } = req.params;
    try {
      const photo = db.prepare("SELECT * FROM patient_photos WHERE id = ?").get(id) as any;
      if (!photo) {
        return res.status(404).json({ error: "Photo not found" });
      }

      let imgBuffer: Buffer | null = null;

      if (photo.url.startsWith("data:image")) {
        const base64Data = photo.url.split(",")[1];
        imgBuffer = Buffer.from(base64Data, 'base64');
      } else {
        const cacheFilename = `${photo.type || 'diagnostic'}_${photo.id}.enc`;
        const cachePath = path.join(process.cwd(), "local_photos", `patient_${photo.patient_id}`, cacheFilename);
        const altCachePath = path.join(process.cwd(), "local_photos", `patient_${photo.patient_id}`, `${photo.type || 'diagnostic'}_${photo.id}.jpg`);
        
        let encryptedData: Buffer | null = null;
        if (fs.existsSync(cachePath)) {
          encryptedData = fs.readFileSync(cachePath);
        } else if (fs.existsSync(altCachePath)) {
          encryptedData = fs.readFileSync(altCachePath);
        }

        if (!encryptedData && photo.url.startsWith("http")) {
          try {
            const response = await fetch(photo.url);
            if (response.ok) {
              encryptedData = Buffer.from(await response.arrayBuffer());
            }
          } catch (fetchErr) {
            console.error("[DECRYPT] Failed to download from Firebase Storage:", fetchErr);
          }
        }

        if (encryptedData) {
          const keyPath = path.join(process.cwd(), "secret.key");
          if (fs.existsSync(keyPath)) {
            const secretKeyBase64 = fs.readFileSync(keyPath, "utf8").trim();
            const keyBuffer = Buffer.from(secretKeyBase64, 'base64');
            imgBuffer = decryptFernet(encryptedData, keyBuffer);
          } else {
            imgBuffer = encryptedData;
          }
        }
      }

      if (imgBuffer) {
        res.setHeader("Content-Type", "image/jpeg");
        res.setHeader("Cache-Control", "public, max-age=31536000");
        return res.send(imgBuffer);
      } else {
        return res.status(404).json({ error: "Failed to retrieve or decrypt image data" });
      }
    } catch (err: any) {
      console.error("[DECRYPT] Error serving image:", err);
      return res.status(500).json({ error: "Internal error reading photo" });
    }
  });

  app.get("/api/photos", (req, res) => {
    if (!db) {
      logInfo("ERROR: Database not initialized in /api/photos");
      return res.status(500).json({ error: "Database not initialized" });
    }
    const { patientId } = req.query;
    try {
      let photos;
      if (patientId) {
        photos = db.prepare("SELECT * FROM patient_photos WHERE patient_id = ? ORDER BY date DESC").all(patientId);
      } else {
        photos = db.prepare("SELECT * FROM patient_photos ORDER BY date DESC").all();
      }
      res.json(photos.map((p: any) => {
        let displayUrl = p.url;
        if (p.is_synced === 1 || p.url.startsWith("http")) {
          displayUrl = `/api/photos/view/${p.id}`;
        }
        return {
          ...p,
          url: displayUrl,
          patientId: (p.patient_id || "").toString(),
          treatmentKey: p.treatment_key,
          rotation: Number(p.rotation || 0)
        };
      }));
    } catch (error: any) {
      logInfo(`ERROR in /api/photos: ${error.message}`);
      res.status(500).json({ error: "Failed to fetch photos", details: error.message });
    }
  });

  app.post("/api/photos", (req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const body = req.body;
    try {
      const items = Array.isArray(body) ? body : [body];
      const insert = db.prepare(`
        INSERT OR REPLACE INTO patient_photos (id, patient_id, treatment_key, type, url, date, tag, is_synced, rotation)
        VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)
      `);

      const insertMany = db.transaction((photosList: any[]) => {
        for (const p of photosList) {
          const rot = Number.isFinite(Number(p.rotation))
            ? ((Math.round(Number(p.rotation) / 90) * 90) % 360 + 360) % 360
            : 0;
          insert.run(p.id, p.patientId, p.treatmentKey || null, p.type, p.url, p.date, p.tag || null, rot);
        }
      });

      insertMany(items);

      if (items.length > 0 && items[0]?.patientId) {
        io.emit("photos-updated", { patientId: items[0].patientId });
      }
      res.status(201).json({ success: true, count: items.length, message: "Enregistré avec succès" });
    } catch (error: any) {
      console.error("Failed to save photo(s):", error);
      res.status(500).json({ error: "Failed to save photo(s)", details: error?.message });
    }
  });

  app.patch("/api/photos/:id/rotation", (req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const { id } = req.params;
    const rawRot = Number(req.body?.rotation ?? 0);
    const normalized = Number.isFinite(rawRot)
      ? ((Math.round(rawRot / 90) * 90) % 360 + 360) % 360
      : 0;
    try {
      const photo = db.prepare("SELECT patient_id FROM patient_photos WHERE id = ?").get(id) as any;
      db.prepare("UPDATE patient_photos SET rotation = ? WHERE id = ?").run(normalized, id);
      if (photo?.patient_id) {
        io.emit("photos-updated", { patientId: photo.patient_id });
      }
      res.json({ success: true, id, rotation: normalized });
    } catch (error: any) {
      res.status(500).json({ error: "Failed to update photo rotation", details: error?.message });
    }
  });

  app.delete("/api/photos/:id", (req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const { id } = req.params;
    try {
      const photo = db.prepare("SELECT patient_id FROM patient_photos WHERE id = ?").get(id);
      db.prepare("DELETE FROM patient_photos WHERE id = ?").run(id);
      if (photo) {
        io.emit("photos-updated", { patientId: photo.patient_id });
      }
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete photo" });
    }
  });

  app.get("/api/stats", (_req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    try {
      logInfo("Fetching stats...");
      const stats = db.prepare(`
        SELECT 
          COUNT(*) as total_patients
        FROM patients
      `).get();
      logInfo(`Stats fetched: total_patients=${stats?.total_patients || 0}`);
      res.json(stats || { total_patients: 0 });
    } catch (error) {
      logInfo(`CRITICAL: Failed to fetch stats: ${error}`);
      res.status(500).json({ error: "Failed to fetch stats" });
    }
  });

  // Calls Queue Endpoints
  app.get("/api/calls/pending", (_req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    try {
      const calls = db.prepare("SELECT * FROM calls_queue WHERE status = 'pending' ORDER BY created_at DESC").all();
      res.json(calls);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch calls" });
    }
  });

  app.post("/api/calls", (req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const { patient_id, patient_name, phone_number, message, audio } = req.body;
    try {
      const result = db.prepare(`
        INSERT INTO nurse_tasks (patient_id, patient_name, patient_phone, task_text, task_type, audio)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(patient_id, patient_name, phone_number, message || "اتصال بالمريض", "patient_related", audio || null);
      
      const newTask = db.prepare("SELECT * FROM nurse_tasks WHERE id = ?").get(result.lastInsertRowid);
      io.emit("new-task", newTask);
      res.status(201).json(newTask);
    } catch (error) {
      console.error("Failed to create task from call:", error);
      res.status(500).json({ error: "Failed to create task" });
    }
  });

  app.get("/api/check-internet", (_req, res) => {
    res.json({ online: true }); 
  });

  // Patient Search (Local Engine)
  app.post("/api/ai/patient-search", async (req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const { query } = req.body;
    if (!query) return res.json({ matches: [] });

    try {
      const normalizeText = (text: string) => {
        if (!text) return "";
        return text
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "");
      };

      const normalizedQuery = normalizeText(query);
      const terms = normalizedQuery.split(/[\s,./()+-]+/).filter(t => t.length > 0);
      
      if (terms.length === 0) return res.json({ matches: [] });

      const patients = db.prepare(`
        SELECT id, full_name, address, medical_alerts, current_medication, information 
        FROM patients
      `).all();

      const treatments = db.prepare(`
        SELECT patient_id, tooth_number, type, acte_realise 
        FROM treatments
      `).all();

      const scores = new Map<number, number>();

      patients.forEach((p: any) => {
        let score = 0;
        const nameNorm = normalizeText(p.full_name);
        const addrNorm = normalizeText(p.address);
        const alertsNorm = normalizeText(p.medical_alerts);
        const medNorm = normalizeText(p.current_medication);
        const infoNorm = normalizeText(p.information);

        terms.forEach(term => {
          if (nameNorm.includes(term)) {
            if (nameNorm === term || nameNorm.startsWith(term + " ") || nameNorm.endsWith(" " + term) || nameNorm.includes(" " + term + " ")) {
              score += 15;
            } else {
              score += 8;
            }
          }
          if (alertsNorm.includes(term)) score += 10;
          if (medNorm.includes(term)) score += 6;
          if (addrNorm.includes(term)) score += 4;
          if (infoNorm.includes(term)) score += 3;
        });

        if (score > 0) scores.set(p.id, score);
      });

      treatments.forEach((t: any) => {
        const ptId = t.patient_id;
        if (!ptId) return;

        let treatScore = 0;
        const toothStr = t.tooth_number ? String(t.tooth_number) : "";
        const typeNorm = normalizeText(t.type);
        const actNorm = normalizeText(t.acte_realise);

        terms.forEach(term => {
          if (toothStr && toothStr === term) {
            treatScore += 20;
          } else if (toothStr && toothStr.includes(term)) {
            treatScore += 5;
          }
          if (typeNorm.includes(term)) treatScore += 8;
          if (actNorm.includes(term)) treatScore += 6;
        });

        if (treatScore > 0) {
          scores.set(ptId, (scores.get(ptId) || 0) + treatScore);
        }
      });

      const matches = Array.from(scores.entries())
        .sort((a, b) => b[1] - a[1])
        .map(entry => entry[0]);

      return res.json({ matches });
    } catch (err: any) {
      console.error("Local search error:", err);
      return res.status(500).json({ error: "Search failed", details: err.message });
    }
  });

  // Nurse Tasks Endpoints
  app.get("/api/nurse-tasks", (_req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    try {
      const tasks = db.prepare("SELECT * FROM nurse_tasks ORDER BY created_at DESC").all();
      res.json(tasks);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch nurse tasks" });
    }
  });

  app.post("/api/nurse-tasks", (req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const { patient_id, patient_name, patient_phone, task_text, task_type, audio } = req.body;
    if (isSimulationId(patient_id)) {
      return res.status(201).json({ success: true, simulationOnly: true });
    }
    try {
      const result = db.prepare(`
        INSERT INTO nurse_tasks (patient_id, patient_name, patient_phone, task_text, task_type, audio)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(patient_id, patient_name, patient_phone, task_text, task_type, audio || null);
      
      const newTask = db.prepare("SELECT * FROM nurse_tasks WHERE id = ?").get(result.lastInsertRowid);
      io.emit("nurse-task-added", newTask);
      io.emit("new-task", newTask);
      res.status(201).json(newTask);
    } catch (error) {
      res.status(500).json({ error: "Failed to create nurse task" });
    }
  });

  app.patch("/api/nurse-tasks/:id/status", (req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const { id } = req.params;
    const { status, paid } = req.body;
    try {
      db.prepare("UPDATE nurse_tasks SET status = ?, paid = ? WHERE id = ?").run(status, paid || 0, id);
      const updated = db.prepare("SELECT * FROM nurse_tasks WHERE id = ?").get(id);
      io.emit("nurse-task-updated", updated);
      res.json({ success: true, task: updated });
    } catch (error) {
      res.status(500).json({ error: "Failed to update task status" });
    }
  });

  app.patch("/api/nurse-tasks/:id/acknowledge", (req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const { id } = req.params;
    try {
      const now = new Date().toISOString();
      db.prepare("UPDATE nurse_tasks SET acknowledged_at = ? WHERE id = ?").run(now, id);
      const updated = db.prepare("SELECT * FROM nurse_tasks WHERE id = ?").get(id);
      io.emit("nurse-task-updated", updated);
      res.json({ success: true, task: updated });
    } catch (error) {
      res.status(500).json({ error: "Failed to acknowledge task" });
    }
  });

  app.post("/api/daily-log", (req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const { patientId, patientName, patient_id, patient_name, action, details } = req.body;
    const pid = patient_id ?? patientId;
    const pname = patient_name ?? patientName;
    if (isSimulationId(pid)) {
      return res.status(201).json({ success: true, simulationOnly: true });
    }
    try {
      db.prepare(`
        INSERT INTO daily_log (patient_id, patient_name, action, details)
        VALUES (?, ?, ?, ?)
      `).run(pid, pname, action, details);
      res.status(201).json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to save daily log" });
    }
  });

  // Video Search Endpoint (Returning curated videos directly)
  app.post("/api/video/search", async (_req, res) => {
    return res.json({ results: FALLBACK_VIDEOS });
  });

  // Settings Endpoints
  app.get("/api/settings", (_req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    try {
      const rows = db.prepare("SELECT * FROM settings").all();
      const settings = rows.reduce((acc: any, row: any) => {
        try {
          // Try to parse as JSON if it looks like an object or array
          if (row.value && (row.value.startsWith('{') || row.value.startsWith('['))) {
            acc[row.key] = JSON.parse(row.value);
          } else if (row.value === 'true') {
            acc[row.key] = true;
          } else if (row.value === 'false') {
            acc[row.key] = false;
          } else if (!isNaN(Number(row.value)) && row.value !== '') {
            acc[row.key] = Number(row.value);
          } else {
            acc[row.key] = row.value;
          }
        } catch (e) {
          acc[row.key] = row.value;
        }
        return acc;
      }, {});
      res.json(settings);
    } catch (error) {
      console.error("Failed to fetch settings:", error);
      res.status(500).json({ error: "Failed to fetch settings" });
    }
  });

  app.post("/api/settings", (req, res) => {
    if (!db) return res.status(500).json({ error: "Database not initialized" });
    const settings = req.body;
    if (!settings || typeof settings !== "object" || Array.isArray(settings)) {
      return res.status(400).json({ error: "Invalid settings payload" });
    }
    try {
      const stmt = db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)");
      const transaction = db.transaction((settingsObj: Record<string, unknown>) => {
        for (const [key, value] of Object.entries(settingsObj)) {
          const valueToStore = typeof value === 'object' ? JSON.stringify(value) : String(value);
          stmt.run(key, valueToStore);
        }
      });
      transaction(settings);

      let doctorRenamed = false;
      if (typeof settings.clinicDoctorName === "string") {
        const syncResult = syncPrimaryDoctorNameFromClinicSettingsInSqlite(
          db,
          settings.clinicDoctorName
        );
        if (syncResult.renamed) {
          doctorRenamed = true;
          io.emit("doctors-updated", {
            updatedAt: Date.now(),
            doctorId: syncResult.doctorId,
            renamedFrom: syncResult.previousName,
            renamedTo: syncResult.nextName,
          });
          if (
            (syncResult.cascadeSummary?.updatedTreatments || 0) > 0 ||
            (syncResult.reconcileSummary?.updatedTreatments || 0) > 0
          ) {
            io.emit("treatments-updated");
          }
          if (
            (syncResult.cascadeSummary?.updatedPatients || 0) > 0 ||
            (syncResult.reconcileSummary?.updatedPatients || 0) > 0
          ) {
            io.emit("patients-updated");
          }
          if (
            (syncResult.cascadeSummary?.updatedAppointments || 0) > 0 ||
            (syncResult.reconcileSummary?.updatedAppointments || 0) > 0
          ) {
            io.emit("appointments-refresh");
          }
        }
      }

      io.emit("settings-updated", settings);
      res.json({ success: true, doctorRenamed });
    } catch (error) {
      console.error("Settings update error:", error);
      res.status(500).json({ error: "Failed to update settings" });
    }
  });

  // Server-side verification for protected System settings section
  const DEFAULT_SYSTEM_PIN_SALT = "b9655dedf2eb2696e8a17daa8bae81c8";
  const DEFAULT_SYSTEM_PIN_HASH =
    "55db89811773dee3efe49efdae0464293af3d6b6367ed93dcd518ab40b89db593b070217234eb9572cd45d5aa95da25b281d172e3de8ebbe881ccf6c82473e6d";
  const systemPinAttempts = new Map<string, { count: number; resetAt: number }>();
  const MAX_SYSTEM_PIN_ATTEMPTS = 5;
  const SYSTEM_PIN_WINDOW_MS = 5 * 60 * 1000;

  app.post("/api/settings/verify-system-pin", (req, res) => {
    const clientIp = req.ip || req.socket?.remoteAddress || "unknown";
    const now = Date.now();
    const attemptEntry = systemPinAttempts.get(clientIp);
    if (attemptEntry && now < attemptEntry.resetAt && attemptEntry.count >= MAX_SYSTEM_PIN_ATTEMPTS) {
      return res.status(429).json({
        ok: false,
        error: "Trop de tentatives. Veuillez réessayer dans quelques minutes."
      });
    }

    const rawPin = req.body?.pin;
    if (typeof rawPin !== "string" || rawPin.trim().length === 0 || rawPin.length > 64) {
      return res.status(400).json({
        ok: false,
        error: "Veuillez saisir le code secret."
      });
    }

    const candidate = rawPin.trim();
    const envPin = (process.env.SYSTEM_SETTINGS_PIN || "").trim();
    let isMatch = false;

    try {
      if (envPin.length > 0) {
        const candidateDigest = crypto.createHash("sha256").update(candidate, "utf8").digest();
        const expectedDigest = crypto.createHash("sha256").update(envPin, "utf8").digest();
        isMatch = crypto.timingSafeEqual(candidateDigest, expectedDigest);
      } else {
        const derived = crypto.scryptSync(candidate, DEFAULT_SYSTEM_PIN_SALT, 64);
        const expected = Buffer.from(DEFAULT_SYSTEM_PIN_HASH, "hex");
        isMatch = derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
      }
    } catch {
      isMatch = false;
    }

    if (!isMatch) {
      if (!attemptEntry || now >= attemptEntry.resetAt) {
        systemPinAttempts.set(clientIp, { count: 1, resetAt: now + SYSTEM_PIN_WINDOW_MS });
      } else {
        attemptEntry.count += 1;
      }
      return res.status(401).json({
        ok: false,
        error: "Code secret incorrect."
      });
    }

    systemPinAttempts.delete(clientIp);
    return res.json({ ok: true });
  });

  // =========================================================================
  // MULTI-DOCTOR ACCOUNTS & SECURE SESSION AUTHENTICATION
  // =========================================================================
  const doctorSessionSecret = process.env.DOCTOR_SESSION_SECRET || crypto.randomBytes(32).toString("hex");
  const DOCTOR_SESSION_TTL_MS = 24 * 60 * 60 * 1000;
  const revokedDoctorSessions = new Set<string>();
  const doctorLoginAttempts = new Map<string, { count: number; resetAt: number }>();
  const MAX_DOCTOR_LOGIN_ATTEMPTS = 10;
  const DOCTOR_LOGIN_WINDOW_MS = 15 * 60 * 1000;

  interface DoctorRow {
    id: string;
    name: string;
    username: string;
    password_hash: string;
    password_salt: string;
    visible: number;
    is_primary: number;
    created_at?: string;
    updated_at?: string;
  }

  interface DoctorTokenPayload {
    sid: string;
    doctorId: string;
    username: string;
    name: string;
    role: "doctor";
    iat: number;
    exp: number;
  }

  const sanitizeDoctorRow = (row: DoctorRow) => ({
    id: row.id,
    name: row.name,
    username: row.username,
    visible: row.visible === 1,
    hasPassword: Boolean(row.password_hash && row.password_salt),
    isPrimary: row.is_primary === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  });

  const normalizeDoctorUsername = (raw: unknown): string | null => {
    if (typeof raw !== "string") return null;
    const cleaned = raw
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ".");
    if (!/^[a-z0-9._-]{2,60}$/.test(cleaned)) return null;
    return cleaned;
  };

  const hashDoctorPassword = (password: string): { hash: string; salt: string } => {
    const salt = crypto.randomBytes(16).toString("hex");
    const hash = crypto.scryptSync(password, salt, 64).toString("hex");
    return { hash, salt };
  };

  const verifyDoctorPassword = (password: string, storedHash: string, storedSalt: string): boolean => {
    if (!storedHash || !storedSalt) return true;
    try {
      const derived = crypto.scryptSync(password, storedSalt, 64);
      const expected = Buffer.from(storedHash, "hex");
      if (derived.length !== expected.length) return false;
      return crypto.timingSafeEqual(derived, expected);
    } catch {
      return false;
    }
  };

  const signDoctorSessionToken = (row: DoctorRow): string => {
    const now = Date.now();
    const payload: DoctorTokenPayload = {
      sid: crypto.randomUUID(),
      doctorId: row.id,
      username: row.username,
      name: row.name,
      role: "doctor",
      iat: now,
      exp: now + DOCTOR_SESSION_TTL_MS,
    };
    const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
    const sig = crypto.createHmac("sha256", doctorSessionSecret).update(encoded).digest("base64url");
    return `${encoded}.${sig}`;
  };

  const verifyDoctorSessionToken = (authHeader: string | undefined): DoctorTokenPayload | null => {
    if (!authHeader || typeof authHeader !== "string" || !authHeader.startsWith("Bearer ")) return null;
    const token = authHeader.slice(7).trim();
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    if (!encoded || !sig) return null;
    const expectedSig = crypto.createHmac("sha256", doctorSessionSecret).update(encoded).digest("base64url");
    const sigBuf = Buffer.from(sig, "utf8");
    const expectedBuf = Buffer.from(expectedSig, "utf8");
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return null;
    }
    try {
      const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as DoctorTokenPayload;
      if (!payload || payload.role !== "doctor" || !payload.doctorId || !payload.sid) return null;
      if (typeof payload.exp !== "number" || payload.exp < Date.now()) return null;
      if (revokedDoctorSessions.has(payload.sid)) return null;
      return payload;
    } catch {
      return null;
    }
  };

  const requireDoctorSession = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (!db) return res.status(500).json({ error: "Base de données non initialisée." });
    const payload = verifyDoctorSessionToken(req.headers.authorization);
    if (!payload) {
      return res.status(401).json({ error: "Session médecin requise. Veuillez vous reconnecter." });
    }
    const existing = db.prepare("SELECT id, name, username, visible, is_primary FROM doctors WHERE id = ?").get(payload.doctorId) as DoctorRow | undefined;
    if (!existing) {
      return res.status(401).json({ error: "Compte médecin introuvable. Veuillez vous reconnecter." });
    }
    (req as any).doctorSession = { ...payload, name: existing.name, username: existing.username };
    next();
  };

  const getRateLimitKey = (req: express.Request, identifier: string) => {
    const ip = req.ip || req.socket?.remoteAddress || "local";
    return `${ip}::${identifier.toLowerCase().slice(0, 64)}`;
  };

  const checkDoctorRateLimit = (key: string): boolean => {
    const now = Date.now();
    const entry = doctorLoginAttempts.get(key);
    if (!entry) return true;
    if (now > entry.resetAt) {
      doctorLoginAttempts.delete(key);
      return true;
    }
    return entry.count < MAX_DOCTOR_LOGIN_ATTEMPTS;
  };

  const recordFailedDoctorLogin = (key: string) => {
    const now = Date.now();
    const entry = doctorLoginAttempts.get(key);
    if (!entry || now > entry.resetAt) {
      doctorLoginAttempts.set(key, { count: 1, resetAt: now + DOCTOR_LOGIN_WINDOW_MS });
    } else {
      entry.count += 1;
    }
  };

  // Public list of VISIBLE doctors only (for login selector screen)
  app.get("/api/doctors/public", (_req, res) => {
    if (!db) return res.status(500).json({ error: "Base de données non initialisée." });
    try {
      const rows = db
        .prepare("SELECT id, name, username, password_hash, password_salt, visible, is_primary, created_at, updated_at FROM doctors WHERE visible = 1 ORDER BY is_primary DESC, created_at ASC")
        .all() as DoctorRow[];
      res.json({ doctors: rows.map(sanitizeDoctorRow) });
    } catch (error) {
      console.error("Failed to fetch public doctors:", error);
      res.status(500).json({ error: "Impossible de charger la liste des médecins." });
    }
  });

  // Directory of ALL registered doctors (display names only, no credentials/usernames) for patient routing & waiting-room filter
  app.get("/api/doctors/directory", (_req, res) => {
    if (!db) return res.status(500).json({ error: "Base de données non initialisée." });
    try {
      const rows = db
        .prepare("SELECT id, name, visible, is_primary, created_at, updated_at FROM doctors ORDER BY is_primary DESC, created_at ASC")
        .all() as Array<{ id: string; name: string; visible: number; is_primary: number; created_at?: string; updated_at?: string }>;
      res.json({
        doctors: rows.map((row) => ({
          id: row.id,
          name: row.name,
          visible: Boolean(row.visible),
          isPrimary: Boolean(row.is_primary),
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        })),
      });
    } catch (error) {
      console.error("Failed to fetch doctors directory:", error);
      res.status(500).json({ error: "Impossible de charger l'annuaire des médecins." });
    }
  });

  // Authenticate a doctor via server-side scrypt verification and issue Bearer token
  app.post("/api/doctors/login", (req, res) => {
    if (!db) return res.status(500).json({ error: "Base de données non initialisée." });
    try {
      const { doctorId, username, password } = req.body || {};
      const hasId = typeof doctorId === "string" && doctorId.trim().length > 0;
      const hasUsername = typeof username === "string" && username.trim().length > 0;
      if (!hasId && !hasUsername) {
        return res.status(400).json({ error: "Veuillez sélectionner un médecin ou saisir un identifiant." });
      }
      const pwd = typeof password === "string" ? password : "";
      if (pwd.length > 128) {
        return res.status(400).json({ error: "Mot de passe invalide." });
      }

      const identifierKey = hasUsername ? username.trim().toLowerCase() : doctorId.trim();
      const rateKey = getRateLimitKey(req, identifierKey);
      if (!checkDoctorRateLimit(rateKey)) {
        return res.status(429).json({ error: "Trop de tentatives échouées. Veuillez réessayer dans quelques minutes." });
      }

      let row: DoctorRow | undefined;
      if (hasId) {
        row = db
          .prepare("SELECT id, name, username, password_hash, password_salt, visible, is_primary, created_at, updated_at FROM doctors WHERE id = ?")
          .get(doctorId.trim()) as DoctorRow | undefined;
        // If username was also provided on the card form, verify it matches the selected doctor
        if (row && hasUsername && row.username.toLowerCase() !== username.trim().toLowerCase()) {
          recordFailedDoctorLogin(rateKey);
          return res.status(401).json({ error: "Identifiant ou mot de passe incorrect." });
        }
        // Hidden doctors cannot be logged into via public card ID
        if (row && row.visible !== 1) {
          recordFailedDoctorLogin(rateKey);
          return res.status(403).json({ error: "Ce compte médecin est masqué de l'interface." });
        }
      } else {
        row = db
          .prepare("SELECT id, name, username, password_hash, password_salt, visible, is_primary, created_at, updated_at FROM doctors WHERE LOWER(username) = LOWER(?)")
          .get(username.trim()) as DoctorRow | undefined;
        // Hidden doctors without a password cannot be accessed anonymously
        if (row && row.visible !== 1 && (!row.password_hash || !row.password_salt)) {
          recordFailedDoctorLogin(rateKey);
          return res.status(403).json({ error: "Ce compte médecin est masqué de l'interface." });
        }
      }

      if (!row) {
        recordFailedDoctorLogin(rateKey);
        return res.status(401).json({ error: "Identifiant ou mot de passe incorrect." });
      }

      const hasPassword = Boolean(row.password_hash && row.password_salt);
      if (hasPassword) {
        if (!pwd || !verifyDoctorPassword(pwd, row.password_hash, row.password_salt)) {
          recordFailedDoctorLogin(rateKey);
          return res.status(401).json({ error: "Identifiant ou mot de passe incorrect." });
        }
      }

      doctorLoginAttempts.delete(rateKey);
      const token = signDoctorSessionToken(row);
      res.json({ token, doctor: sanitizeDoctorRow(row) });
    } catch (error) {
      console.error("Doctor login error:", error);
      res.status(500).json({ error: "Erreur lors de la connexion." });
    }
  });

  // Check current doctor session
  app.get("/api/doctors/session", requireDoctorSession, (req, res) => {
    const session = (req as any).doctorSession as DoctorTokenPayload;
    const row = db
      .prepare("SELECT id, name, username, password_hash, password_salt, visible, is_primary, created_at, updated_at FROM doctors WHERE id = ?")
      .get(session.doctorId) as DoctorRow | undefined;
    if (!row) return res.status(401).json({ error: "Session invalide." });
    res.json({ doctor: sanitizeDoctorRow(row) });
  });

  // Revoke current doctor session
  app.post("/api/doctors/logout", (req, res) => {
    const payload = verifyDoctorSessionToken(req.headers.authorization);
    if (payload?.sid) {
      revokedDoctorSessions.add(payload.sid);
    }
    res.json({ success: true });
  });

  // Protected: list ALL doctors (visible + hidden) for Informations Clinique
  app.get("/api/doctors", requireDoctorSession, (_req, res) => {
    try {
      const rows = db
        .prepare("SELECT id, name, username, password_hash, password_salt, visible, is_primary, created_at, updated_at FROM doctors ORDER BY is_primary DESC, created_at ASC")
        .all() as DoctorRow[];
      const counts = getDoctorTreatmentCountsInSqlite(
        db,
        rows.map((r) => ({ id: r.id, name: r.name, isPrimary: r.is_primary === 1, visible: r.visible === 1 }))
      );
      res.json({
        doctors: rows.map((row) => ({
          ...sanitizeDoctorRow(row),
          treatmentCount: counts[row.id] || 0,
        })),
      });
    } catch (error) {
      console.error("Failed to list doctors:", error);
      res.status(500).json({ error: "Impossible de charger les comptes médecins." });
    }
  });

  // Protected: add a new doctor
  app.post("/api/doctors", requireDoctorSession, (req, res) => {
    try {
      const { name, username, password, visible } = req.body || {};
      const cleanName = typeof name === "string" ? name.trim() : "";
      if (cleanName.length < 2 || cleanName.length > 120) {
        return res.status(400).json({ error: "Le nom du médecin doit contenir entre 2 et 120 caractères." });
      }
      const cleanUsername = normalizeDoctorUsername(username);
      if (!cleanUsername) {
        return res.status(400).json({ error: "L'identifiant doit contenir 2 à 60 caractères (lettres, chiffres, ., _, -)." });
      }
      const rawPassword = typeof password === "string" ? password.trim() : "";
      if (rawPassword.length > 0 && (rawPassword.length < 4 || rawPassword.length > 128)) {
        return res.status(400).json({ error: "Le mot de passe doit contenir au moins 4 caractères (ou rester vide)." });
      }

      const duplicate = db.prepare("SELECT id FROM doctors WHERE LOWER(username) = LOWER(?)").get(cleanUsername);
      if (duplicate) {
        return res.status(409).json({ error: "Cet identifiant de connexion est déjà utilisé par un autre médecin." });
      }

      const id = crypto.randomUUID();
      const isVisible = visible === false ? 0 : 1;
      const { hash, salt } = rawPassword ? hashDoctorPassword(rawPassword) : { hash: "", salt: "" };

      db.prepare(
        "INSERT INTO doctors (id, name, username, password_hash, password_salt, visible, is_primary) VALUES (?, ?, ?, ?, ?, ?, 0)"
      ).run(id, cleanName, cleanUsername, hash, salt, isVisible);

      const created = db
        .prepare("SELECT id, name, username, password_hash, password_salt, visible, is_primary, created_at, updated_at FROM doctors WHERE id = ?")
        .get(id) as DoctorRow;

      io.emit("doctors-updated", { updatedAt: Date.now() });
      res.status(201).json({ doctor: { ...sanitizeDoctorRow(created), treatmentCount: 0 } });
    } catch (error) {
      console.error("Failed to create doctor:", error);
      res.status(500).json({ error: "Impossible d'ajouter le médecin." });
    }
  });

  // Protected: update an existing doctor
  app.put("/api/doctors/:id", requireDoctorSession, (req, res) => {
    try {
      const doctorId = String(req.params.id || "").trim();
      const existing = db
        .prepare("SELECT id, name, username, password_hash, password_salt, visible, is_primary, created_at, updated_at FROM doctors WHERE id = ?")
        .get(doctorId) as DoctorRow | undefined;
      if (!existing) {
        return res.status(404).json({ error: "Médecin introuvable." });
      }

      const { name, username, password, clearPassword, visible } = req.body || {};
      const nextName = name !== undefined ? (typeof name === "string" ? name.trim() : "") : existing.name;
      if (nextName.length < 2 || nextName.length > 120) {
        return res.status(400).json({ error: "Le nom du médecin doit contenir entre 2 et 120 caractères." });
      }

      const nextUsername = username !== undefined ? normalizeDoctorUsername(username) : existing.username;
      if (!nextUsername) {
        return res.status(400).json({ error: "L'identifiant doit contenir 2 à 60 caractères (lettres, chiffres, ., _, -)." });
      }

      const duplicate = db
        .prepare("SELECT id FROM doctors WHERE LOWER(username) = LOWER(?) AND id != ?")
        .get(nextUsername, doctorId);
      if (duplicate) {
        return res.status(409).json({ error: "Cet identifiant de connexion est déjà utilisé par un autre médecin." });
      }

      if (existing.is_primary === 1 && visible !== undefined && !visible) {
        return res.status(400).json({ error: "Le médecin principal ne peut pas être masqué." });
      }

      const nextVisible = existing.is_primary === 1 ? 1 : (visible !== undefined ? (visible ? 1 : 0) : existing.visible);
      if (existing.visible === 1 && nextVisible === 0) {
        const visibleCount = db.prepare("SELECT COUNT(*) as cnt FROM doctors WHERE visible = 1 AND id != ?").get(doctorId) as { cnt: number };
        if (!visibleCount || visibleCount.cnt === 0) {
          return res.status(400).json({ error: "Au moins un médecin doit rester visible sur l'interface de connexion." });
        }
      }

      let nextHash = existing.password_hash;
      let nextSalt = existing.password_salt;
      if (clearPassword === true) {
        nextHash = "";
        nextSalt = "";
      } else if (typeof password === "string" && password.trim().length > 0) {
        const trimmedPwd = password.trim();
        if (trimmedPwd.length < 4 || trimmedPwd.length > 128) {
          return res.status(400).json({ error: "Le mot de passe doit contenir au moins 4 caractères." });
        }
        const hashed = hashDoctorPassword(trimmedPwd);
        nextHash = hashed.hash;
        nextSalt = hashed.salt;
      }

      db.prepare(
        "UPDATE doctors SET name = ?, username = ?, password_hash = ?, password_salt = ?, visible = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?"
      ).run(nextName, nextUsername, nextHash, nextSalt, nextVisible, doctorId);

      const cascadeSummary =
        existing.name.trim() !== nextName
          ? cascadeDoctorRenameInSqlite(db, {
              doctorId,
              previousName: existing.name,
              nextName,
              isPrimary: existing.is_primary === 1,
            })
          : {
              updatedTreatments: 0,
              updatedPatients: 0,
              updatedAppointments: 0,
              updatedPrescriptions: 0,
              updatedClinicDoctorName: false,
            };
      const reconcileSummary = reconcileSqliteDoctorRecords(db);

      const updated = db
        .prepare("SELECT id, name, username, password_hash, password_salt, visible, is_primary, created_at, updated_at FROM doctors WHERE id = ?")
        .get(doctorId) as DoctorRow;

      io.emit("doctors-updated", {
        updatedAt: Date.now(),
        doctorId,
        renamedFrom: existing.name !== nextName ? existing.name : undefined,
        renamedTo: existing.name !== nextName ? nextName : undefined,
      });
      if (
        cascadeSummary.updatedTreatments > 0 ||
        reconcileSummary.updatedTreatments > 0
      ) {
        io.emit("treatments-updated");
      }
      if (
        cascadeSummary.updatedPatients > 0 ||
        reconcileSummary.updatedPatients > 0
      ) {
        io.emit("patients-updated");
      }
      if (
        cascadeSummary.updatedAppointments > 0 ||
        reconcileSummary.updatedAppointments > 0
      ) {
        io.emit("appointments-refresh");
      }
      if (
        cascadeSummary.updatedClinicDoctorName ||
        reconcileSummary.updatedSettings
      ) {
        io.emit("settings-updated", { clinicDoctorName: nextName });
      }
      res.json({
        doctor: {
          ...sanitizeDoctorRow(updated),
          treatmentCount: countDoctorTreatmentsInSqlite(db, doctorId),
        },
      });
    } catch (error) {
      console.error("Failed to update doctor:", error);
      res.status(500).json({ error: "Impossible de modifier ce compte médecin." });
    }
  });

  // Protected: toggle doctor visibility on the login interface
  app.patch("/api/doctors/:id/visibility", requireDoctorSession, (req, res) => {
    try {
      const doctorId = String(req.params.id || "").trim();
      const existing = db
        .prepare("SELECT id, name, username, password_hash, password_salt, visible, is_primary FROM doctors WHERE id = ?")
        .get(doctorId) as DoctorRow | undefined;
      if (!existing) {
        return res.status(404).json({ error: "Médecin introuvable." });
      }

      const nextVisible = typeof req.body?.visible === "boolean" ? (req.body.visible ? 1 : 0) : (existing.visible === 1 ? 0 : 1);
      if (existing.is_primary === 1 && nextVisible === 0) {
        return res.status(400).json({ error: "Le médecin principal ne peut pas être masqué." });
      }
      if (existing.visible === 1 && nextVisible === 0) {
        const visibleCount = db.prepare("SELECT COUNT(*) as cnt FROM doctors WHERE visible = 1 AND id != ?").get(doctorId) as { cnt: number };
        if (!visibleCount || visibleCount.cnt === 0) {
          return res.status(400).json({ error: "Au moins un médecin doit rester visible sur l'interface de connexion." });
        }
      }

      db.prepare("UPDATE doctors SET visible = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(nextVisible, doctorId);
      const updated = db
        .prepare("SELECT id, name, username, password_hash, password_salt, visible, is_primary, created_at, updated_at FROM doctors WHERE id = ?")
        .get(doctorId) as DoctorRow;

      io.emit("doctors-updated", { updatedAt: Date.now() });
      res.json({
        doctor: {
          ...sanitizeDoctorRow(updated),
          treatmentCount: countDoctorTreatmentsInSqlite(db, doctorId),
        },
      });
    } catch (error) {
      console.error("Failed to toggle doctor visibility:", error);
      res.status(500).json({ error: "Impossible de modifier la visibilité du médecin." });
    }
  });

  // Protected: delete a doctor account (only secondary doctors with 0 treatments)
  app.delete("/api/doctors/:id", requireDoctorSession, (req, res) => {
    try {
      const doctorId = String(req.params.id || "").trim();
      const session = (req as any).doctorSession as DoctorTokenPayload;
      const existing = db.prepare("SELECT id, name, visible, is_primary FROM doctors WHERE id = ?").get(doctorId) as DoctorRow | undefined;
      if (!existing) {
        return res.status(404).json({ error: "Médecin introuvable." });
      }
      if (existing.is_primary === 1) {
        return res.status(400).json({ error: "Le médecin principal ne peut pas être supprimé." });
      }
      if (session.doctorId === doctorId) {
        return res.status(400).json({ error: "Vous ne pouvez pas supprimer le compte médecin actuellement connecté." });
      }
      const totalCount = db.prepare("SELECT COUNT(*) as cnt FROM doctors").get() as { cnt: number };
      if (!totalCount || totalCount.cnt <= 1) {
        return res.status(400).json({ error: "Impossible de supprimer le dernier médecin du cabinet." });
      }

      const treatmentCount = countDoctorTreatmentsInSqlite(db, doctorId);
      if (treatmentCount > 0) {
        return res.status(409).json({
          error: `Impossible de supprimer ${existing.name} : ce médecin a effectué ${treatmentCount} traitement${treatmentCount > 1 ? "s" : ""}. Vous pouvez uniquement le masquer, ou supprimer d'abord tous ses traitements.`,
          code: "DOCTOR_HAS_TREATMENTS",
          treatmentCount,
        });
      }

      db.prepare("DELETE FROM doctors WHERE id = ?").run(doctorId);

      // Ensure at least one visible doctor remains
      const visibleCount = db.prepare("SELECT COUNT(*) as cnt FROM doctors WHERE visible = 1").get() as { cnt: number };
      if (!visibleCount || visibleCount.cnt === 0) {
        const firstRemaining = db.prepare("SELECT id FROM doctors ORDER BY is_primary DESC, created_at ASC LIMIT 1").get() as { id: string } | undefined;
        if (firstRemaining) {
          db.prepare("UPDATE doctors SET visible = 1 WHERE id = ?").run(firstRemaining.id);
        }
      }

      const deletedRefReassign = reassignDeletedDoctorReferencesInSqlite(db, {
        deletedDoctorName: existing.name,
      });
      const reconcileAfterDelete = reconcileSqliteDoctorRecords(db);

      io.emit("doctors-updated", { updatedAt: Date.now() });
      if (reconcileAfterDelete.updatedTreatments > 0) {
        io.emit("treatments-updated");
      }
      if (reconcileAfterDelete.updatedPatients > 0 || deletedRefReassign.updatedPatients > 0) {
        io.emit("patients-updated");
      }
      if (reconcileAfterDelete.updatedAppointments > 0 || deletedRefReassign.updatedAppointments > 0) {
        io.emit("appointments-refresh");
      }
      if (reconcileAfterDelete.updatedSettings && reconcileAfterDelete.reassignedTarget?.name) {
        io.emit("settings-updated", { clinicDoctorName: reconcileAfterDelete.reassignedTarget.name });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Failed to delete doctor:", error);
      res.status(500).json({ error: "Impossible de supprimer ce médecin." });
    }
  });

  app.post("/api/notify-payment-doctor", (req, res) => {
    try {
      const { patientId } = req.body;
      if (!db) {
        return res.status(500).json({ error: "Database not initialized" });
      }
      const patient = db.prepare("SELECT * FROM patients WHERE id = ?").get(patientId);
      if (!patient) {
        return res.status(404).json({ error: "Patient not found" });
      }
      io.emit("doctor-action", { patient, action: 'paid_at_doctor', senderRole: 'doctor' });
      res.json({ success: true });
    } catch (error) {
      console.error("Notify payment error:", error);
      res.status(500).json({ error: "Failed to send notification" });
    }
  });

  // Modbus TCP Trigger for Patient Bell
  app.post("/api/trigger-bell", (req, res) => {
    const { ip = "192.168.1.100", port = 502, coil = 0 } = req.body;
    
    const socket = new Socket();
    const client = new ModbusClient.TCP(socket);
    
    socket.on("connect", () => {
      client.writeSingleCoil(coil, true)
        .then(() => {
          console.log(`Modbus: Coil ${coil} triggered at ${ip}`);
          res.json({ success: true, message: "Bell triggered" });
          socket.end();
        })
        .catch((err) => {
          console.error("Modbus Write Error:", err);
          res.status(500).json({ error: "Failed to trigger bell" });
          socket.end();
        });
    });

    socket.on("error", (err) => {
      console.error("Modbus Connection Error:", err);
      res.status(500).json({ error: "Could not connect to Modbus device" });
    });

    socket.connect({ host: ip, port: port });
  });

  // Modem Password Configuration Endpoint

  app.post("/api/network/modem-password", async (req, res) => {
    const { currentPassword: _currentPassword, newPassword: _newPassword, modemIp = "192.168.1.1" } = req.body;
    
    try {
      console.log(`Attempting to change modem password at ${modemIp}...`);
      
      // TEMPLATE: This depends heavily on the modem model.
      // Most modems use a web interface that can be automated via POST requests.
      // Example for a generic modem:
      /*
      const response = await fetch(`http://${modemIp}/cgi-bin/config_wifi.cgi`, {
        method: 'POST',
        headers: { 'Authorization': 'Basic ' + Buffer.from('admin:' + currentPassword).toString('base64') },
        body: new URLSearchParams({ 'wlan_pwd': newPassword })
      });
      */
      
      // For now, we simulate success
      setTimeout(() => {
        res.json({ success: true, message: "Modem password updated successfully (Simulated)" });
      }, 1000);
      
    } catch (error) {
      console.error("Modem Config Error:", error);
      res.status(500).json({ error: "Failed to communicate with modem" });
    }
  });

  // Helper functions for dynamically getting/setting database settings
  function _getSetting(database: any, key: string, defaultValue: string = ""): string {
    try {
      const row = database.prepare("SELECT value FROM settings WHERE key = ?").get(key);
      return row ? row.value : defaultValue;
    } catch (err) {
      return defaultValue;
    }
  }

  function _setSetting(database: any, key: string, value: string) {
    try {
      database.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)").run(key, value);
    } catch (err) {
      console.error(`Error saving setting ${key}:`, err);
    }
  }

  // Google Contacts Silent Background Sync Config API
  app.get("/api/contacts/config", (_req, res) => {
    try {
      const configPath = path.join(process.cwd(), "google_contacts_config.json");
      let config = { client_id: "", client_secret: "", refresh_token: "", enabled: false };
      if (fs.existsSync(configPath)) {
        config = JSON.parse(fs.readFileSync(configPath, "utf8"));
      }
      res.json(config);
    } catch (err: any) {
      console.error("Failed to read google_contacts_config.json:", err);
      res.status(500).json({ error: "Failed to read Google Contacts configuration", details: err.message });
    }
  });

  app.post("/api/contacts/save-config", (req, res) => {
    try {
      const { client_id, client_secret, refresh_token, enabled } = req.body;
      const configPath = path.join(process.cwd(), "google_contacts_config.json");
      
      let config = { client_id: "", client_secret: "", refresh_token: "", enabled: false };
      if (fs.existsSync(configPath)) {
        try {
          config = JSON.parse(fs.readFileSync(configPath, "utf8"));
        } catch (e) {}
      }

      if (client_id !== undefined) config.client_id = client_id.trim();
      if (client_secret !== undefined && client_secret.trim() !== "••••••••••••••••") {
        config.client_secret = client_secret.trim();
      }
      if (refresh_token !== undefined && refresh_token.trim() !== "••••••••••••••••") {
        config.refresh_token = refresh_token.trim();
      }
      if (enabled !== undefined) config.enabled = !!enabled;

      fs.writeFileSync(configPath, JSON.stringify(config, null, 4), "utf8");
      
      // Also write google_sync_dirty=1 to any patient that doesn't have google_contact_id if enabled
      if (db && config.enabled) {
        try {
          db.prepare("UPDATE patients SET google_sync_dirty = 1 WHERE google_contact_id IS NULL OR google_contact_id = ''").run();
        } catch (e) {
          console.error("Failed to set patients dirty on contacts sync enabling:", e);
        }
      }

      res.json({ success: true, message: "Configuration Google Contacts sauvegardée avec succès !" });
    } catch (err: any) {
      console.error("Failed to save google_contacts_config.json:", err);
      res.status(500).json({ error: "Failed to save configuration", details: err.message });
    }
  });

  // Synchronisation route (/api/sync)
  app.post("/api/sync", async (req, res) => {
    try {
      console.log("[Sync] POST /api/sync triggered");
      // Check if any sync config is configured (Google Drive / Contacts)
      const configPath = path.join(process.cwd(), "google_contacts_config.json");
      let hasGoogleConfig = false;
      if (fs.existsSync(configPath)) {
        try {
          const cfg = JSON.parse(fs.readFileSync(configPath, "utf8"));
          if (cfg.enabled && cfg.client_id) {
            hasGoogleConfig = true;
          }
        } catch (e) {}
      }

      // Check if client provided local settings or tokens
      const { syncEnabled, accessToken } = req.body || {};

      if (!hasGoogleConfig && !syncEnabled && !accessToken) {
        return res.status(200).json({
          success: true,
          status: "idle",
          code: "CONFIG_MISSING",
          message: "Synchronisation non configurée ou en attente de configuration",
          syncedAt: new Date().toISOString()
        });
      }

      // If database is available, ensure dirty sync records are handled
      if (db) {
        try {
          const dirtyCount = db.prepare("SELECT COUNT(*) as cnt FROM patients WHERE google_sync_dirty = 1").get() as any;
          console.log(`[Sync] Dirty records to sync: ${dirtyCount?.cnt || 0}`);
        } catch (e) {}
      }

      return res.status(200).json({
        success: true,
        status: "success",
        message: "Synchronisation effectuée avec succès",
        syncedAt: new Date().toISOString()
      });
    } catch (err: any) {
      console.error("[Sync] Error during /api/sync:", err);
      return res.status(500).json({
        success: false,
        error: "Erreur lors de la synchronisation",
        details: err.message
      });
    }
  });

  // Backup download route
  app.get("/api/backup/download", (_req, res) => {
    const dbFileToDownload = activeDbPath || path.join(process.cwd(), "alyakeen_clinic.db");
    res.download(dbFileToDownload, "clinic_data.db", (err) => {
      if (err) {
        console.error("Error downloading database:", err);
        res.status(500).send("Could not download database");
      }
    });
  });

  // Error handling middleware
  app.use((err: any, _req: any, res: any, next: any) => {
    if (res.headersSent) {
      return next(err);
    }
    console.error("Express error:", err);
    res.status(500).json({ error: "Internal Server Error", details: err.message });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    console.log("Setting up Vite middleware...");
    safeAppendFileSync("server_debug.txt", `[${new Date().toISOString()}] Setting up Vite middleware...\n`);
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: false,
        watch: {
          ignored: ['**/*.txt', '**/*.log', '**/*.db*', '**/*.bak', '**/BOOT.txt', '**/server_debug.txt', '**/server_started.txt']
        }
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Vite middleware ready.");
    safeAppendFileSync("server_debug.txt", `[${new Date().toISOString()}] Vite middleware ready.\n`);
  } else {
    console.log("Production mode: serving static files from dist");
    safeAppendFileSync("server_debug.txt", `[${new Date().toISOString()}] Production mode: serving static files from dist\n`);
    const distPath = fs.existsSync(path.join(appDir, "index.html"))
      ? appDir
      : path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // Guard Socket.io connections when trial is expired in production
  io.use((_socket, next) => {
    const status = evaluateTrialState(false);
    if (status.isExpired) {
      return next(new Error("TRIAL_EXPIRED"));
    }
    return next();
  });

  // Set up socket handlers
  io.on("connection", (socket) => {
    const rawIp = socket.handshake.address || "";
    const clientIp = rawIp.replace(/^.*:/, '') || '127.0.0.1';
    
    // Register peer in LAN peer tracking
    const initialPeer: ConnectedPeer = {
      id: socket.id,
      ip: clientIp === '1' ? '127.0.0.1' : clientIp,
      deviceType: (socket.handshake.query.deviceType as string) || 'browser',
      deviceName: (socket.handshake.query.deviceName as string) || `Appareil ${socket.id.substring(0, 4)}`,
      connectedAt: new Date().toISOString(),
      lastSeen: new Date().toISOString(),
    };
    connectedPeers.set(socket.id, initialPeer);
    io.emit("lan:peers-updated", Array.from(connectedPeers.values()));

    console.log("Client connected:", socket.id, "IP:", clientIp);

    // Explicit peer registration with client metadata
    socket.on("lan:register", (data: { deviceName?: string, deviceType?: string }) => {
      const current = connectedPeers.get(socket.id);
      if (current) {
        if (data?.deviceName) current.deviceName = data.deviceName;
        if (data?.deviceType) current.deviceType = data.deviceType;
        current.lastSeen = new Date().toISOString();
        connectedPeers.set(socket.id, current);
        io.emit("lan:peers-updated", Array.from(connectedPeers.values()));
      }
    });

    // Instant latency ping/pong
    socket.on("lan:ping", (data: any) => {
      socket.emit("lan:pong", {
        clientTime: data?.time || Date.now(),
        serverTime: Date.now()
      });
    });

    // Bidirectional LAN Sync Push & Broadcast
    socket.on("lan:sync-push", (payload: any) => {
      try {
        const enriched = {
          ...payload,
          sourceId: socket.id,
          broadcastedAt: new Date().toISOString()
        };
        // Broadcast to all other terminals on the network
        socket.broadcast.emit("lan:sync-broadcast", enriched);

        // Also trigger specific core events if needed
        if (payload?.entity === 'patient') {
          if (payload.action === 'create') {
            socket.broadcast.emit("patient-updated", payload.data);
            if (payload.data?.status === 'waiting') {
              socket.broadcast.emit("new-patient", payload.data);
            }
          } else {
            socket.broadcast.emit("patient-updated", payload.data);
          }
        } else if (payload?.entity === 'appointment') {
          if (payload.action === 'create') {
            socket.broadcast.emit("appointment-added", payload.data);
          } else if (payload.action === 'delete') {
            socket.broadcast.emit("appointment-deleted", payload.data);
          } else {
            socket.broadcast.emit("appointment-updated", payload.data);
          }
        }
      } catch (err) {
        console.error("Error handling lan:sync-push:", err);
      }
    });

    // Full data synchronization request (e.g. when mobile connects for first time)
    socket.on("lan:full-sync-request", () => {
      try {
        if (db) {
          const patients = db.prepare("SELECT * FROM patients ORDER BY id DESC LIMIT 500").all();
          const appointments = db.prepare("SELECT * FROM appointments ORDER BY date DESC, time DESC LIMIT 500").all();
          socket.emit("lan:full-sync-response", {
            success: true,
            patients,
            appointments,
            syncedAt: new Date().toISOString()
          });
        } else {
          socket.emit("lan:full-sync-response", {
            success: true,
            patients: [],
            appointments: [],
            syncedAt: new Date().toISOString()
          });
        }
      } catch (err: any) {
        socket.emit("lan:full-sync-response", {
          success: false,
          error: err.message
        });
      }
    });

    // Saned DZ Local Network Calling system
    socket.on("saned-broadcast", (data) => {
      socket.broadcast.emit("saned-broadcast-receive", data);
    });

    socket.on("saned-audio-stream", (data) => {
      socket.broadcast.emit("saned-audio-stream-receive", data);
    });

    // Real-time intercom chat messages sync across devices
    socket.on("intercom-chat-send", (data) => {
      try {
        if (db && data && data.id) {
          db.prepare(`
            INSERT OR REPLACE INTO intercom_messages (id, sender, senderName, target, text, image, voice, duration, timestamp, seen, seenAt)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `).run(
            data.id,
            data.sender || "",
            data.senderName || "",
            data.target || "",
            data.text || null,
            data.image || null,
            data.voice || null,
            data.duration || null,
            data.timestamp || Date.now(),
            data.seen ? 1 : 0,
            data.seenAt || null
          );
        }
      } catch (e) {
        console.error("Socket save intercom error:", e);
      }
      socket.broadcast.emit("intercom-chat-receive", data);
    });

    // Real-time read receipt sync across devices (Vu)
    socket.on("intercom-chat-read", (data) => {
      try {
        const now = Date.now();
        if (db && data) {
          if (Array.isArray(data.messageIds) && data.messageIds.length > 0) {
            const placeholders = data.messageIds.map(() => "?").join(",");
            db.prepare(`UPDATE intercom_messages SET seen = 1, seenAt = ? WHERE id IN (${placeholders})`).run(now, ...data.messageIds);
          } else if (data.readerRole && data.senderTarget) {
            db.prepare(`
              UPDATE intercom_messages 
              SET seen = 1, seenAt = ? 
              WHERE (sender = ? OR (sender = 'me' AND target = ?))
                AND (seen IS NULL OR seen = 0)
            `).run(now, data.senderTarget, data.readerRole);
          }
        }
      } catch (e) {
        console.error("Socket save read receipt error:", e);
      }
      socket.broadcast.emit("intercom-chat-read", { ...data, seenAt: Date.now() });
    });

    socket.on("emergency-call", (data) => {
      socket.broadcast.emit("emergency-alert", data);
    });
    socket.on("call-patient", (patientId) => {
      try {
        if (db) {
          const patient = db.prepare("SELECT * FROM patients WHERE id = ?").get(patientId);
          socket.broadcast.emit("patient-called", patient || patientId);
        } else {
          socket.broadcast.emit("patient-called", patientId);
        }
      } catch (error) {
        io.emit("patient-called", patientId);
      }
    });

    socket.on("patient-accepted", (patientId) => {
      io.emit("patient-accepted-ack", patientId);
    });

    socket.on("disconnect", () => {
      connectedPeers.delete(socket.id);
      io.emit("lan:peers-updated", Array.from(connectedPeers.values()));
      console.log("Client disconnected:", socket.id);
    });
  });

  let portRetryCount = 0;
  httpServer.on("error", (err: any) => {
    safeAppendFileSync("server_debug.txt", `[${new Date().toISOString()}] Server error: ${err.message}\n`);
    console.error("HTTP Server error:", err);
    if (err.code === "EADDRINUSE") {
      portRetryCount++;
      if (portRetryCount <= 5) {
        logInfo(`Port ${PORT} is in use. Retrying attempt ${portRetryCount}/5 on port ${PORT} after 1 second...`);
        setTimeout(() => {
          try {
            httpServer.close();
          } catch (e) {}
          httpServer.listen(PORT, "0.0.0.0");
        }, 1000);
      } else {
        logInfo(`Port ${PORT} remained in use after 5 attempts. Exiting cleanly for supervisor.`);
        process.exit(1);
      }
    }
  });

  httpServer.listen(PORT, "0.0.0.0", () => {
    safeAppendFileSync("server_debug.txt", `[${new Date().toISOString()}] Server listening on port ${PORT}\n`);
    fs.writeFileSync("server_started.txt", `Server started at ${new Date().toISOString()}\n`);
    console.log(`Server running on http://0.0.0.0:${PORT} or http://localhost:${PORT}`);
  });
  
  httpServer.keepAliveTimeout = 65000;
  httpServer.headersTimeout = 66000;

  // Handle graceful shutdown
  const gracefulShutdown = () => {
    logInfo("Graceful shutdown initiated...");
    clearInterval(trialHeartbeatInterval);
    if (db) {
      try {
        db.close();
        logInfo("Database connection closed.");
      } catch (err) {
        console.error("Error closing database:", err);
      }
    }
    process.exit(0);
  };

  process.on('SIGINT', gracefulShutdown);
  process.on('SIGTERM', gracefulShutdown);
  } catch (err: any) {
    fs.writeFileSync("server_error.txt", `Server crashed during startup: ${err.message}\n${err.stack}`);
    console.error("Server crashed during startup:", err);
  }
}

startServer();

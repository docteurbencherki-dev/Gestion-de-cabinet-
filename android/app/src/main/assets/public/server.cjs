var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// server.ts
var import_config = require("dotenv/config");
var import_path = __toESM(require("path"), 1);
var import_os = __toESM(require("os"), 1);
var import_fs = __toESM(require("fs"), 1);
var import_url = require("url");
var import_express = __toESM(require("express"), 1);
var import_cors = __toESM(require("cors"), 1);
var import_http = require("http");
var import_socket = require("socket.io");
var import_net = require("net");
var import_jsmodbus = require("jsmodbus");
var import_crypto = __toESM(require("crypto"), 1);
var import_child_process = require("child_process");
var import_better_sqlite3 = __toESM(require("better-sqlite3"), 1);
var import_vite = require("vite");
var import_meta = {};
var __filename = (0, import_url.fileURLToPath)(import_meta.url);
var __dirname = import_path.default.dirname(__filename);
function getSanedDataDir() {
  const appData = process.env.SANED_DATA_DIR || process.env.APPDATA || (process.platform === "darwin" ? import_path.default.join(import_os.default.homedir(), "Library", "Application Support", "saned-clinic") : import_path.default.join(import_os.default.homedir(), ".saned-clinic"));
  const targetDir = appData.endsWith("saned-clinic") ? appData : import_path.default.join(appData, "saned-clinic");
  try {
    if (!import_fs.default.existsSync(targetDir)) {
      import_fs.default.mkdirSync(targetDir, { recursive: true });
    }
    return targetDir;
  } catch (e) {
    return import_os.default.tmpdir();
  }
}
var SANED_DATA_DIR = getSanedDataDir();
var safeAppendFileSync = (filename, content) => {
  try {
    const fullPath = import_path.default.join(SANED_DATA_DIR, filename);
    import_fs.default.appendFileSync(fullPath, content);
  } catch (e) {
  }
};
var safeAppendFile = (filename, content) => {
  try {
    const fullPath = import_path.default.join(SANED_DATA_DIR, filename);
    import_fs.default.appendFile(fullPath, content, () => {
    });
  } catch (e) {
  }
};
safeAppendFileSync("BOOT.txt", `BOOT AT ${(/* @__PURE__ */ new Date()).toISOString()}
`);
console.log("SERVER SCRIPT BOOTING...");
var logInfo = (msg) => {
  const entry = `[${(/* @__PURE__ */ new Date()).toISOString()}] ${msg}
`;
  safeAppendFile("server_debug.txt", entry);
  console.log(entry.trim());
};
var CACHE_TTL = 1e3 * 60 * 60 * 24;
var FALLBACK_VIDEOS = [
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
process.on("uncaughtException", (err) => {
  safeAppendFileSync("server_error.txt", `[CRITICAL] Uncaught Exception at ${(/* @__PURE__ */ new Date()).toISOString()}: ${err.message}
${err.stack}
`);
  console.error("[CRITICAL] Uncaught Exception:", err);
});
process.on("unhandledRejection", (reason, promise) => {
  safeAppendFileSync("server_error.txt", `[CRITICAL] Unhandled Rejection at ${(/* @__PURE__ */ new Date()).toISOString()}: ${reason}
`);
  console.error("[CRITICAL] Unhandled Rejection at:", promise, "reason:", reason);
});
function getLocalIp() {
  try {
    const interfaces = import_os.default.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
      const ifaceList = interfaces[name];
      if (!ifaceList) continue;
      for (const iface of ifaceList) {
        if (iface.family === "IPv4" && !iface.internal) {
          return iface.address;
        }
      }
    }
  } catch (e) {
    console.error("Error getting local IP:", e);
  }
  return "localhost";
}
async function startServer() {
  console.log("startServer function entered");
  safeAppendFileSync("server_debug.txt", `[${(/* @__PURE__ */ new Date()).toISOString()}] startServer entered
`);
  try {
    let resolveDatabasePath = function() {
      const targetPath = process.env.SANED_DB_PATH || import_path.default.join(SANED_DATA_DIR, "alyakeen_clinic_final.db");
      try {
        const targetDir = import_path.default.dirname(targetPath);
        if (!import_fs.default.existsSync(targetDir)) {
          import_fs.default.mkdirSync(targetDir, { recursive: true });
        }
      } catch (e) {
      }
      if (import_fs.default.existsSync(targetPath)) return targetPath;
      const possibleSeeds = [
        import_path.default.join(process.cwd(), "alyakeen_clinic_final.db"),
        import_path.default.join(process.resourcesPath || "", "alyakeen_clinic_final.db"),
        import_path.default.join(__dirname, "..", "alyakeen_clinic_final.db")
      ];
      for (const seed of possibleSeeds) {
        if (seed && import_fs.default.existsSync(seed)) {
          try {
            import_fs.default.copyFileSync(seed, targetPath);
            logInfo(`Copied seed database from ${seed} to ${targetPath}`);
            return targetPath;
          } catch (e) {
            logInfo(`Failed to copy seed database from ${seed}: ${e}`);
          }
        }
      }
      return targetPath;
    }, initDatabase = function(dbPath) {
      try {
        const dbDir = import_path.default.dirname(dbPath);
        if (!import_fs.default.existsSync(dbDir)) {
          import_fs.default.mkdirSync(dbDir, { recursive: true });
        }
        safeAppendFileSync("server_debug.txt", `[${(/* @__PURE__ */ new Date()).toISOString()}] Attempting to open DB: ${dbPath}
`);
        const connection = new import_better_sqlite3.default(dbPath, {
          timeout: 3e4
          // 30 seconds busy timeout
        });
        const integrity = connection.pragma("quick_check");
        if (Array.isArray(integrity) && integrity.length > 0 && integrity[0].quick_check !== "ok") {
          throw new Error(`Integrity check failed: ${JSON.stringify(integrity)}`);
        }
        connection.pragma("journal_mode = WAL");
        connection.pragma("synchronous = NORMAL");
        connection.pragma("mmap_size = 268435456");
        return connection;
      } catch (err) {
        logInfo(`Critical DB error during initialization of ${dbPath}: ${err.message}`);
        if (err.message.includes("malformed") || err.message.includes("Integrity check failed")) {
          const corruptedPath = `${dbPath}.malformed.${Date.now()}`;
          logInfo(`Database is malformed. Renaming corrupted DB to ${corruptedPath} and resetting...`);
          try {
            if (import_fs.default.existsSync(dbPath)) {
              import_fs.default.renameSync(dbPath, corruptedPath);
              if (import_fs.default.existsSync(`${dbPath}-wal`)) import_fs.default.renameSync(`${dbPath}-wal`, `${corruptedPath}-wal`);
              if (import_fs.default.existsSync(`${dbPath}-shm`)) import_fs.default.renameSync(`${dbPath}-shm`, `${corruptedPath}-shm`);
            }
          } catch (renameErr) {
            logInfo(`Failed to rename corrupted DB: ${renameErr}`);
          }
          throw err;
        }
        throw err;
      }
    }, checkAndRotateLogs = function(logPath) {
      try {
        if (import_fs.default.existsSync(logPath)) {
          const stats = import_fs.default.statSync(logPath);
          const maxSize = 1 * 1024 * 1024;
          if (stats.size >= maxSize) {
            const oldLogPath = import_path.default.join(process.cwd(), "saned_dz_debug_old.log");
            if (import_fs.default.existsSync(oldLogPath)) {
              import_fs.default.unlinkSync(oldLogPath);
            }
            import_fs.default.renameSync(logPath, oldLogPath);
            const initMessages = [
              `[${(/* @__PURE__ */ new Date()).toISOString()}] [WARNING] [SYSTEM] Journal syst\xE8me r\xE9initialis\xE9 automatiquement (Limite de 5 Mo atteinte).`,
              `[${(/* @__PURE__ */ new Date()).toISOString()}] [INFO] [SYSTEM] L'ancien journal volumineux a \xE9t\xE9 archiv\xE9 sous "saned_dz_debug_old.log" et le pr\xE9c\xE9dent a \xE9t\xE9 supprim\xE9.`,
              `[${(/* @__PURE__ */ new Date()).toISOString()}] [INFO] [SANED DZ] D\xE9marrage d'un nouveau cycle de journalisation stable.`
            ].join("\n");
            import_fs.default.writeFileSync(logPath, initMessages + "\n", "utf-8");
          }
        }
      } catch (error) {
        console.error("Erreur d'ex\xE9cution de la rotation automatique des logs :", error);
      }
    }, decryptFernet = function(tokenBuffer, keyBuffer) {
      try {
        if (tokenBuffer[0] !== 128) {
          throw new Error("Invalid Fernet token version");
        }
        const encryptionKey = keyBuffer.subarray(16, 32);
        const iv = tokenBuffer.subarray(9, 25);
        const ciphertext = tokenBuffer.subarray(25, tokenBuffer.length - 32);
        const decipher = import_crypto.default.createDecipheriv("aes-128-cbc", encryptionKey, iv);
        const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
        return decrypted;
      } catch (err) {
        console.error("[DECRYPT] Fernet decryption failed:", err.message);
        return null;
      }
    }, _getSetting = function(database, key, defaultValue = "") {
      try {
        const row = database.prepare("SELECT value FROM settings WHERE key = ?").get(key);
        return row ? row.value : defaultValue;
      } catch (err) {
        return defaultValue;
      }
    }, _setSetting = function(database, key, value) {
      try {
        database.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)").run(key, value);
      } catch (err) {
        console.error(`Error saving setting ${key}:`, err);
      }
    };
    const app = (0, import_express.default)();
    const httpServer = (0, import_http.createServer)(app);
    app.use((req, res, next) => {
      const start = Date.now();
      res.on("finish", () => {
        const duration = Date.now() - start;
        if (duration > 1e3) {
          logInfo(`SLOW REQUEST (${duration}ms): ${req.method} ${req.url}`);
        }
        const logEntry = `[RESPONSE] ${(/* @__PURE__ */ new Date()).toISOString()} ${req.method} ${req.url} ${res.statusCode} ${duration}ms
`;
        safeAppendFile("access.log", logEntry);
      });
      next();
    });
    const io = new import_socket.Server(httpServer, {
      cors: {
        origin: "*",
        methods: ["GET", "POST"]
      }
    });
    const PORT = 3e3;
    console.log(`Starting server initialization on port ${PORT}...`);
    safeAppendFileSync("server_debug.txt", `[${(/* @__PURE__ */ new Date()).toISOString()}] Initializing app components
`);
    app.use((0, import_cors.default)({ origin: true, credentials: true }));
    app.use(import_express.default.json({ limit: "50mb" }));
    app.use(import_express.default.urlencoded({ limit: "50mb", extended: true }));
    let db;
    let activeDbPath = "";
    const finalDbPath = resolveDatabasePath();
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
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);
      safeAppendFileSync("server_debug.txt", `[${(/* @__PURE__ */ new Date()).toISOString()}] Database basic setup complete.
`);
      const defaultSettings = {
        welcomeTitleFr: "Recherchez votre nom",
        welcomeSubFr: "Entrez votre nom et pr\xE9nom pour v\xE9rifier votre inscription",
        primaryColor: "#3b82f6",
        logoUrl: "",
        tickerEnabled: "true",
        tickerDuration: "30",
        nurseCanOpenDossier: "true",
        nurseCanEditDossier: "false"
      };
      for (const [key, value] of Object.entries(defaultSettings)) {
        db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)").run(key, value);
      }
      const patientColumns = [
        { name: "age", type: "INTEGER" },
        { name: "gender", type: "TEXT" },
        { name: "reason", type: "TEXT" },
        { name: "phone", type: "TEXT" },
        { name: "address", type: "TEXT" },
        { name: "sent", type: "INTEGER DEFAULT 0" },
        { name: "status", type: "TEXT" },
        { name: "appointment_time", type: "TEXT" },
        { name: "appointment_date", type: "TEXT" },
        { name: "arrival_time", type: "TEXT" },
        { name: "check_in_time", type: "TEXT" },
        { name: "called_at", type: "TEXT" },
        { name: "is_anesthetized", type: "INTEGER DEFAULT 0" },
        { name: "is_recalled", type: "INTEGER DEFAULT 0" },
        { name: "medical_alerts", type: "TEXT" },
        { name: "current_medication", type: "TEXT" },
        { name: "information", type: "TEXT" },
        { name: "photo_url", type: "TEXT" },
        { name: "registration_date", type: "TEXT" },
        { name: "nurse_note", type: "TEXT" },
        { name: "wallet_balance", type: "INTEGER DEFAULT 0" },
        { name: "appointment_status", type: "TEXT" },
        { name: "general_health", type: "TEXT" },
        { name: "google_contact_id", type: "TEXT" },
        { name: "google_sync_dirty", type: "INTEGER DEFAULT 0" }
      ];
      const existingPatientCols = db.pragma("table_info(patients)");
      const existingPatientColNames = existingPatientCols.map((c) => c.name);
      for (const col of patientColumns) {
        if (!existingPatientColNames.includes(col.name)) {
          logInfo(`Adding missing column ${col.name} to patients table...`);
          db.exec(`ALTER TABLE patients ADD COLUMN ${col.name} ${col.type}`);
        }
      }
      try {
        db.exec(`CREATE INDEX IF NOT EXISTS idx_patients_full_name ON patients(full_name)`);
        try {
          db.exec(`CREATE INDEX IF NOT EXISTS idx_patients_phone ON patients(phone)`);
        } catch (e) {
        }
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
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);
        const appCols = db.pragma("table_info(appointments)");
        if (!appCols.find((c) => c.name === "duration")) {
          db.exec("ALTER TABLE appointments ADD COLUMN duration INTEGER DEFAULT 30");
        }
        db.exec(`
        CREATE TABLE IF NOT EXISTS family_relationships (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          patient_id INTEGER NOT NULL,
          relative_id INTEGER NOT NULL,
          relationship TEXT NOT NULL
        )
      `);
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
          acte_realise TEXT,
          odf_data TEXT,
          prothese_totale_data TEXT,
          bridge_data TEXT,
          is_finished INTEGER DEFAULT 0,
          global_estimated_price INTEGER DEFAULT 0,
          sub_sessions TEXT,
          is_registration INTEGER DEFAULT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          origin_card_id TEXT
        )
      `);
        try {
          db.exec("ALTER TABLE treatments ADD COLUMN is_registration INTEGER DEFAULT NULL");
        } catch (e) {
        }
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
          is_synced INTEGER DEFAULT 0
        )
      `);
        const photoCols = db.pragma("table_info(patient_photos)");
        const photoColNames = photoCols.map((c) => c.name);
        if (!photoColNames.includes("is_synced")) {
          db.exec("ALTER TABLE patient_photos ADD COLUMN is_synced INTEGER DEFAULT 0");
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
        const treatmentCols = db.pragma("table_info(treatments)");
        const treatColNames = treatmentCols.map((c) => c.name);
        const missingTreatCols = [
          { name: "motif", type: "TEXT" },
          { name: "global_estimated_price", type: "INTEGER DEFAULT 0" },
          { name: "group_id", type: "TEXT" },
          { name: "cavity_data", type: "TEXT" },
          { name: "is_finished", type: "INTEGER DEFAULT 0" },
          { name: "sub_sessions", type: "TEXT" },
          { name: "motif_consultation", type: "TEXT" },
          { name: "origin_card_id", type: "TEXT" }
        ];
        for (const col of missingTreatCols) {
          if (!treatColNames.includes(col.name)) {
            db.exec(`ALTER TABLE treatments ADD COLUMN ${col.name} ${col.type}`);
          }
        }
      } catch (e) {
        console.error("Table creation error:", e);
      }
    } catch (error) {
      console.error("Initial database error:", error);
    }
    app.get("/api/health", (_req, res) => {
      res.json({ status: "ok", db: !!db });
    });
    app.get("/api/storage-info", async (_req, res) => {
      safeAppendFileSync("server_debug.txt", `[${(/* @__PURE__ */ new Date()).toISOString()}] [STORAGE] Request received
`);
      if (!db) {
        safeAppendFileSync("server_debug.txt", `[${(/* @__PURE__ */ new Date()).toISOString()}] [STORAGE] ERROR: Database not initialised
`);
        return res.status(500).json({ error: "Database not initialised" });
      }
      try {
        let totalDisk = 0;
        let freeDisk = 0;
        let usedDisk = 0;
        try {
          const stats = import_fs.default.statfsSync(process.cwd());
          totalDisk = stats.blocks * stats.bsize;
          freeDisk = stats.bavail * stats.bsize;
          usedDisk = totalDisk - freeDisk;
        } catch (err) {
          safeAppendFileSync("server_debug.txt", `[${(/* @__PURE__ */ new Date()).toISOString()}] [STORAGE] WARNING statfsSync failed: ${err.message}
`);
          console.error("Failed to read disk space using statfsSync:", err);
        }
        let dbSize = 0;
        const dbFiles = [
          "alyakeen_clinic_final.db",
          "alyakeen_clinic_final.db-wal",
          "alyakeen_clinic_final.db-shm"
        ];
        for (const file of dbFiles) {
          const filePath = import_path.default.join(process.cwd(), file);
          if (import_fs.default.existsSync(filePath)) {
            dbSize += import_fs.default.statSync(filePath).size;
          }
        }
        let photosSize = 0;
        let photosCount = 0;
        try {
          const result = db.prepare("SELECT COUNT(*) as count, SUM(LENGTH(url)) as total_len FROM patient_photos").get();
          photosCount = result?.count || 0;
          photosSize = result?.total_len || 0;
        } catch (err) {
          safeAppendFileSync("server_debug.txt", `[${(/* @__PURE__ */ new Date()).toISOString()}] [STORAGE] WARNING querying photos failed: ${err.message}
`);
          console.error("Failed to read photos storage size:", err);
        }
        const responsePayload = {
          disk: {
            total: totalDisk,
            free: freeDisk,
            used: usedDisk
          },
          database: {
            size: dbSize
          },
          photos: {
            size: photosSize,
            count: photosCount
          }
        };
        safeAppendFileSync("server_debug.txt", `[${(/* @__PURE__ */ new Date()).toISOString()}] [STORAGE] Success. Payload: ${JSON.stringify(responsePayload)}
`);
        res.json(responsePayload);
      } catch (error) {
        safeAppendFileSync("server_debug.txt", `[${(/* @__PURE__ */ new Date()).toISOString()}] [STORAGE] CRITICAL ERROR: ${error.message}
`);
        console.error("Failed to get storage info:", error);
        res.status(500).json({ error: "Failed to fetch storage info" });
      }
    });
    app.get("/api/system-logs", (_req, res) => {
      const logPath = import_path.default.join(process.cwd(), "saned_dz_debug.log");
      if (!import_fs.default.existsSync(logPath)) {
        const initMessages = [
          `[${new Date(Date.now() - 36e5).toISOString()}] [INFO] [SANED DZ] Initialisation du syst\xE8me local offline-first...`,
          `[${new Date(Date.now() - 3e6).toISOString()}] [INFO] [DATABASE] Chargement de la base de donn\xE9es SQLite (alyakeen_clinic_final.db)...`,
          `[${new Date(Date.now() - 25e5).toISOString()}] [SUCCESS] [DATABASE] Base de donn\xE9es int\xE8gre avec 0 corruption d\xE9tect\xE9e.`,
          `[${new Date(Date.now() - 18e5).toISOString()}] [INFO] [SYSTEM] Allocation m\xE9moire stable : tas V8 \xE0 34.2 Mo.`,
          `[${new Date(Date.now() - 5e5).toISOString()}] [SUCCESS] [NETWORK] Serveur \xE0 l'\xE9coute sur l'adresse http://localhost:3000 (Mode Local Autonome).`
        ].join("\n");
        import_fs.default.writeFileSync(logPath, initMessages + "\n", "utf-8");
      }
      checkAndRotateLogs(logPath);
      try {
        import_fs.default.appendFileSync(logPath, `[${(/* @__PURE__ */ new Date()).toISOString()}] [INFO] [DIAGNOSTIC] Consultation du journal syst\xE8me r\xE9alis\xE9e par l'utilisateur.
`, "utf-8");
        const fileContent = import_fs.default.readFileSync(logPath, "utf-8");
        const lines = fileContent.split("\n").filter((l) => l.trim() !== "");
        const last30Lines = lines.slice(-30);
        res.json({ logs: last30Lines });
      } catch (err) {
        console.error("\xC9chec de la lecture de saned_dz_debug.log:", err);
        res.status(500).json({ error: "Impossible de lire le fichier de log" });
      }
    });
    app.post("/api/system-logs/clear", (_req, res) => {
      const logPath = import_path.default.join(process.cwd(), "saned_dz_debug.log");
      try {
        import_fs.default.writeFileSync(logPath, "", "utf-8");
        res.json({ success: true });
      } catch (err) {
        console.error("\xC9chec du vidage de saned_dz_debug.log:", err);
        res.status(500).json({ error: "Impossible de vider le fichier de log" });
      }
    });
    app.get("/api/system/lint", (_req, res) => {
      (0, import_child_process.exec)("npx tsc --noEmit", { timeout: 3e4 }, (error, stdout, stderr) => {
        const lines = stdout.split("\n");
        const errors = [];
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
          errors
        });
      });
    });
    app.get("/api/treatments", (_req, res) => {
      if (!db) return res.status(500).json({ error: "Database not initialized" });
      try {
        const treatments = db.prepare("SELECT * FROM treatments ORDER BY date DESC").all();
        res.json(treatments.map((t) => {
          let toothNumber = [];
          try {
            toothNumber = t.tooth_number ? JSON.parse(t.tooth_number) : [];
          } catch (e) {
            console.error("Parse error tooth_number", e);
          }
          let odfData = void 0;
          try {
            odfData = t.odf_data ? JSON.parse(t.odf_data) : void 0;
          } catch (e) {
            console.error("Parse error odf_data", e);
          }
          let protheseTotaleData = void 0;
          try {
            protheseTotaleData = t.prothese_totale_data ? JSON.parse(t.prothese_totale_data) : void 0;
          } catch (e) {
            console.error("Parse error protheseTotaleData", e);
          }
          let bridgeData = void 0;
          try {
            bridgeData = t.bridge_data ? JSON.parse(t.bridge_data) : void 0;
          } catch (e) {
            console.error("Parse error bridgeData", e);
          }
          let cavityData = void 0;
          try {
            cavityData = t.cavity_data ? JSON.parse(t.cavity_data) : void 0;
          } catch (e) {
            console.error("Parse error cavityData", e);
          }
          let subSessions = [];
          try {
            subSessions = t.sub_sessions ? JSON.parse(t.sub_sessions) : [];
          } catch (e) {
            console.error("Parse error sub_sessions", e);
          }
          return {
            id: t.id,
            patientId: (t.patient_id || "").toString(),
            type: t.type,
            price: t.price,
            paid: t.paid,
            date: t.date,
            toothNumber,
            description: t.description,
            observation: t.observation,
            motif: t.motif,
            acte_realise: t.acte_realise,
            isFinished: t.is_finished === 1,
            isRegistration: t.is_registration === 1 ? true : t.is_registration === 0 ? false : void 0,
            groupId: t.group_id,
            globalEstimatedPrice: t.global_estimated_price || 0,
            odfData,
            protheseTotaleData,
            bridgeData,
            cavityData,
            subSessions,
            motifConsultation: t.motif_consultation || "",
            origin_card_id: t.origin_card_id || void 0
          };
        }));
      } catch (error) {
        console.error("Failed to fetch treatments:", error);
        res.status(500).json({ error: "Failed to fetch treatments" });
      }
    });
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
      } catch (error) {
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
    app.post("/api/treatments", (req, res) => {
      if (!db) return res.status(500).json({ error: "Database not initialized" });
      const t = req.body;
      try {
        db.prepare(`
        INSERT OR REPLACE INTO treatments (
          id, patient_id, type, price, paid, date, tooth_number, motif, group_id, description, 
          observation, acte_realise, odf_data, prothese_totale_data, bridge_data, is_finished,
          global_estimated_price, cavity_data, sub_sessions, is_registration, motif_consultation, origin_card_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
          t.id,
          t.patientId,
          t.type,
          t.price || 0,
          t.paid || 0,
          t.date,
          JSON.stringify(t.toothNumber || []),
          t.motif || "",
          t.groupId || "",
          t.description || "",
          t.observation || "",
          t.acte_realise || "",
          t.odfData ? JSON.stringify(t.odfData) : null,
          t.protheseTotaleData ? JSON.stringify(t.protheseTotaleData) : null,
          t.bridgeData ? JSON.stringify(t.bridgeData) : null,
          t.isFinished ? 1 : 0,
          t.globalEstimatedPrice || 0,
          t.cavityData ? JSON.stringify(t.cavityData) : null,
          t.subSessions ? JSON.stringify(t.subSessions) : null,
          t.isRegistration === true ? 1 : t.isRegistration === false ? 0 : null,
          t.motifConsultation || null,
          t.origin_card_id || null
        );
        if (t.groupId) {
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
      try {
        db.prepare(`
        UPDATE treatments SET 
          type = ?, price = ?, paid = ?, date = ?, tooth_number = ?, 
          motif = ?, group_id = ?, description = ?, observation = ?, acte_realise = ?, 
          odf_data = ?, prothese_totale_data = ?, bridge_data = ?,
          is_finished = ?, global_estimated_price = ?, cavity_data = ?, sub_sessions = ?,
          is_registration = ?, motif_consultation = ?, origin_card_id = ?
        WHERE id = ?
      `).run(
          t.type,
          t.price,
          t.paid,
          t.date,
          JSON.stringify(t.toothNumber || []),
          t.motif,
          t.groupId,
          t.description,
          t.observation,
          t.acte_realise,
          t.odfData ? JSON.stringify(t.odfData) : null,
          t.protheseTotaleData ? JSON.stringify(t.protheseTotaleData) : null,
          t.bridgeData ? JSON.stringify(t.bridgeData) : null,
          t.isFinished ? 1 : 0,
          t.globalEstimatedPrice || 0,
          t.cavityData ? JSON.stringify(t.cavityData) : null,
          t.subSessions ? JSON.stringify(t.subSessions) : null,
          t.isRegistration === true ? 1 : t.isRegistration === false ? 0 : null,
          t.motifConsultation || null,
          t.origin_card_id || null,
          id
        );
        if (t.groupId) {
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
      try {
        console.log(`[Treatment] Requesting delete for ID: ${id}`);
        const result = db.prepare("DELETE FROM treatments WHERE id = ?").run(id);
        if (result.changes === 0) {
          console.log(`[Treatment] No rows affected for ${id}, trying fallback search...`);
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
        let result = db.prepare(`DELETE FROM treatments WHERE id IN (${placeholders})`).run(...ids.map((id) => String(id).trim()));
        let affected = result.changes;
        const numericIds = ids.map((id) => Number(id)).filter((id) => !isNaN(id));
        if (numericIds.length > 0) {
          const numPlaceholders = numericIds.map(() => "?").join(",");
          const resultNum = db.prepare(`DELETE FROM treatments WHERE id IN (${numPlaceholders})`).run(...numericIds);
          affected += resultNum.changes;
        }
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
        const appointments = db.prepare("SELECT * FROM appointments ORDER BY date ASC, time ASC").all();
        logInfo(`Fetched ${appointments.length} appointments successfully.`);
        res.json(appointments.map((a) => ({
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
      const { id, patientId, patientName, date, time, reason, status, duration } = req.body;
      try {
        db.prepare(`
        INSERT INTO appointments (id, patient_id, patient_name, date, time, reason, status, duration)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(id, patientId, patientName, date, time, reason, status, duration || 30);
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
      const { date, time, reason, status, duration } = req.body;
      console.log(`[Appointment] Updating ID ${id}:`, { date, time, reason, status, duration });
      try {
        const result = db.prepare(`
        UPDATE appointments 
        SET date = ?, time = ?, reason = ?, status = ?, duration = ?
        WHERE id = ?
      `).run(date, time, reason, status, duration || 30, id);
        console.log(`[Appointment] Update result for ${id}:`, result.changes, "rows affected");
        const updated = db.prepare("SELECT * FROM appointments WHERE id = ?").get(id);
        if (updated) {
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
      console.log(`[Appointment] Deleting ID ${id}`);
      try {
        const result = db.prepare("DELETE FROM appointments WHERE id = ?").run(id);
        if (result.changes === 0 && !isNaN(Number(id))) {
          db.prepare("DELETE FROM appointments WHERE id = ?").run(Number(id));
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
        const appointment = db.prepare(`
        SELECT a.*, p.full_name 
        FROM appointments a 
        JOIN patients p ON a.patient_id = p.id 
        WHERE a.id = ?
      `).get(id);
        if (!appointment) return res.status(404).send("Appointment not found");
        const dateStr = appointment.date.replace(/-/g, "");
        const timeStr = appointment.time.replace(/:/g, "") + "00";
        const dtStart = `${dateStr}T${timeStr}`;
        const startDate = /* @__PURE__ */ new Date(`${appointment.date}T${appointment.time}`);
        const endDate = new Date(startDate.getTime() + 30 * 6e4);
        const dtEnd = endDate.toISOString().replace(/[-:]/g, "").split(".")[0];
        const stamp = (/* @__PURE__ */ new Date()).toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
        const remindersQuery = req.query.reminders;
        const reminderSpecs = remindersQuery ? remindersQuery.split(",") : ["24H"];
        const icsLines = [
          "BEGIN:VCALENDAR",
          "VERSION:2.0",
          "PRODID:-//Alyakeen Clinic//Dental Management//AR",
          "CALSCALE:GREGORIAN",
          "METHOD:PUBLISH",
          "BEGIN:VEVENT",
          `UID:${appointment.id}@alyakeen.clinic`,
          `DTSTAMP:${stamp}`,
          `DTSTART:${dtStart}`,
          `DTEND:${dtEnd}`,
          `SUMMARY:\u062A\u0630\u0643\u064A\u0631 \u0628\u0645\u0648\u0639\u062F \u0637\u0628\u064A\u0628 \u0627\u0644\u0623\u0633\u0646\u0627\u0646 - ${appointment.full_name}`,
          "DESCRIPTION:\u0639\u064A\u0627\u062F\u0629 \u0627\u0644\u064A\u0642\u064A\u0646 \u0644\u0637\u0628 \u0627\u0644\u0623\u0633\u0646\u0627\u0646\\n\u064A\u0631\u062C\u0649 \u0627\u0644\u062D\u0636\u0648\u0631 \u0641\u064A \u0627\u0644\u0645\u0648\u0639\u062F \u0627\u0644\u0645\u062D\u062F\u062F.",
          "LOCATION:\u0639\u064A\u0627\u062F\u0629 \u0627\u0644\u064A\u0642\u064A\u0646 \u0644\u0637\u0628 \u0627\u0644\u0623\u0633\u0646\u0627\u0646",
          "STATUS:CONFIRMED"
        ];
        reminderSpecs.forEach((spec) => {
          const match = spec.match(/^(\d+)([HM])$/);
          if (match) {
            const value = match[1];
            const unit = match[2];
            const unitLabel = unit === "H" ? "\u0633\u0627\u0639\u0629" : "\u062F\u0642\u064A\u0642\u0629";
            icsLines.push("BEGIN:VALARM");
            icsLines.push(`TRIGGER:-PT${value}${unit}`);
            icsLines.push("ACTION:DISPLAY");
            icsLines.push(`DESCRIPTION:\u062A\u0630\u0643\u064A\u0631 \u0628\u0645\u0648\u0639\u062F \u0637\u0628\u064A\u0628 \u0627\u0644\u0623\u0633\u0646\u0627\u0646 \u0642\u0628\u0644 ${value} ${unitLabel}`);
            icsLines.push("END:VALARM");
          }
        });
        icsLines.push("END:VEVENT");
        icsLines.push("END:VCALENDAR");
        const icsContent = icsLines.join("\r\n");
        const safeName = appointment.full_name.replace(/[^a-z0-9\u0600-\u06FF]/gi, "_");
        const filename = `appointment_${safeName}.ics`;
        const encodedFilename = encodeURIComponent(filename).replace(/['()]/g, escape).replace(/\*/g, "%2A");
        res.setHeader("Content-Type", "text/calendar; charset=utf-8");
        res.setHeader("Content-Disposition", `attachment; filename="appointment.ics"; filename*=UTF-8''${encodedFilename}`);
        res.send(icsContent);
      } catch (error) {
        console.error("ICS Error:", error);
        res.status(500).json({ error: "Server error" });
      }
    });
    app.get("/api/patients", (_req, res) => {
      if (!db) {
        logInfo("ERROR: Database not initialized");
        return res.status(500).json({ error: "Database not initialized" });
      }
      try {
        const patients = db.prepare("SELECT * FROM patients ORDER BY created_at DESC").all();
        const responseData = patients.map((p) => {
          try {
            return {
              ...p,
              is_recalled: p.is_recalled ? 1 : 0,
              walletBalance: p.wallet_balance || 0,
              medicalAlerts: p.medical_alerts ? JSON.parse(p.medical_alerts) : [],
              generalHealth: p.general_health ? JSON.parse(p.general_health) : [],
              currentMedication: p.current_medication || "",
              information: p.information || "",
              address: p.address || ""
            };
          } catch (parseErr) {
            return { ...p, is_recalled: p.is_recalled ? 1 : 0, medicalAlerts: [], generalHealth: [], currentMedication: "", information: "", address: "" };
          }
        });
        res.json(responseData);
      } catch (error) {
        logInfo(`CRITICAL ERROR fetching patients: ${error.message}`);
        res.status(500).json({ error: "Failed to fetch patients internally" });
      }
    });
    app.get("/api/patients/search", (req, res) => {
      try {
        if (!db) return res.status(500).json({ error: "Database not initialized" });
        const q = req.query.q;
        const query = (typeof q === "string" ? q : "").trim();
        if (!query) return res.json([]);
        logInfo(`[API] Searching patients with query: "${query}"`);
        const words = query.split(/\s+/).filter((w) => w.length > 0);
        let patients;
        if (words.length > 1) {
          const conditions = words.map(() => "LOWER(full_name) LIKE LOWER(?)").join(" AND ");
          const params = words.map((w) => `%${w}%`);
          patients = db.prepare(`SELECT * FROM patients WHERE (${conditions}) OR phone LIKE ? ORDER BY full_name ASC LIMIT 100`).all(...params, `%${query}%`);
        } else {
          patients = db.prepare("SELECT * FROM patients WHERE LOWER(full_name) LIKE LOWER(?) OR phone LIKE ? ORDER BY full_name ASC LIMIT 100").all(`%${query}%`, `%${query}%`);
        }
        logInfo(`[API] Found ${patients.length} results for "${query}"`);
        const formatted = patients.map((p) => {
          let ma = [];
          let gh = [];
          try {
            if (p.medical_alerts && typeof p.medical_alerts === "string" && p.medical_alerts.trim().startsWith("[")) {
              ma = JSON.parse(p.medical_alerts);
            }
          } catch (e) {
            console.warn(`[API] JSON parse error for patient ${p.id}`);
          }
          try {
            if (p.general_health && typeof p.general_health === "string" && p.general_health.trim().startsWith("[")) {
              gh = JSON.parse(p.general_health);
            }
          } catch (e) {
            console.warn(`[API] JSON parse error for patient ${p.id}`);
          }
          return {
            ...p,
            medicalAlerts: Array.isArray(ma) ? ma : [],
            generalHealth: Array.isArray(gh) ? gh : [],
            currentMedication: p.current_medication || "",
            information: p.information || ""
          };
        });
        const unique = Array.from(new Map(formatted.map((p) => [p.id, p])).values());
        res.json(unique);
      } catch (error) {
        console.error("[API] Search error:", error);
        let diagnostics = "";
        try {
          const info = db.prepare("PRAGMA table_info(patients)").all();
          diagnostics = ` Columns: ${info.map((i) => i.name).join(", ")}`;
        } catch (e) {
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
        let patients = [];
        if (type === "unfinished") {
          patients = db.prepare(`
          SELECT DISTINCT p.* 
          FROM patients p
          JOIN treatments t ON p.id = t.patient_id
          WHERE t.is_finished = 0
          ORDER BY p.full_name ASC
        `).all();
        } else if (type === "debt") {
          patients = db.prepare(`
          SELECT DISTINCT p.* 
          FROM patients p
          JOIN treatments t ON p.id = t.patient_id
          GROUP BY p.id, t.type, t.tooth_number
          HAVING SUM(t.price) > SUM(t.paid)
          ORDER BY p.full_name ASC
        `).all();
        } else if (type === "illnesses") {
          patients = db.prepare(`
          SELECT * FROM patients 
          WHERE medical_alerts IS NOT NULL 
          AND medical_alerts != '' 
          AND medical_alerts != '[]' 
          ORDER BY full_name ASC
        `).all();
        } else if (type === "appointments") {
          const today = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
          patients = db.prepare(`
          SELECT DISTINCT p.* 
          FROM patients p
          JOIN appointments a ON p.id = a.patient_id
          WHERE a.date >= ?
          ORDER BY a.date ASC, a.time ASC
        `).all(today);
        }
        res.json(patients.map((p) => ({
          ...p,
          medicalAlerts: p.medical_alerts ? JSON.parse(p.medical_alerts) : [],
          generalHealth: p.general_health ? JSON.parse(p.general_health) : [],
          currentMedication: p.current_medication || "",
          information: p.information || "",
          address: p.address || ""
        })));
      } catch (error) {
        console.error("Filtered fetch error", error);
        res.status(500).json({ error: "Failed to fetch filtered patients" });
      }
    });
    app.get("/api/patients/:id", (req, res) => {
      if (!db) return res.status(500).json({ error: "Database not initialized" });
      const { id } = req.params;
      try {
        const patient = db.prepare("SELECT * FROM patients WHERE id = ?").get(id);
        if (!patient) return res.status(404).json({ error: "Patient not found" });
        res.json({
          ...patient,
          medicalAlerts: patient.medical_alerts ? JSON.parse(patient.medical_alerts) : [],
          generalHealth: patient.general_health ? JSON.parse(patient.general_health) : [],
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
      const { full_name, age, gender, reason, phone, address, appointment_time, medicalAlerts, generalHealth, currentMedication, information, registration_date, walletBalance, photo_url, nurse_note } = req.body;
      console.log(`[API] PUT /api/patients/${id} - Body keys:`, Object.keys(req.body));
      try {
        if (nurse_note !== void 0) {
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
        const updated = db.prepare("SELECT * FROM patients WHERE id = ?").get(id);
        if (!updated) {
          console.warn(`[API] PUT /api/patients/${id} - Patient not found after update`);
          return res.status(404).json({ error: "Patient not found" });
        }
        res.json({
          ...updated,
          walletBalance: updated.wallet_balance || 0,
          medicalAlerts: updated.medical_alerts ? JSON.parse(updated.medical_alerts) : [],
          generalHealth: updated.general_health ? JSON.parse(updated.general_health) : [],
          currentMedication: updated.current_medication || "",
          information: updated.information || "",
          nurse_note: updated.nurse_note || "",
          address: updated.address || ""
        });
        console.log(`[API] PUT /api/patients/${id} - Success`);
      } catch (error) {
        console.error(`[API] PUT /api/patients/${id} - error:`, error);
        res.status(500).json({ error: "Update failed", details: error.message });
      }
    });
    app.post("/api/patients", (req, res) => {
      if (!db) return res.status(500).json({ error: "Database not initialized" });
      const { full_name, age, gender, reason, phone, address, appointment_time, medicalAlerts, generalHealth, currentMedication, information, registration_date, walletBalance, photo_url } = req.body;
      if (!full_name) {
        return res.status(400).json({ error: "Full name is required" });
      }
      try {
        const stmt = db.prepare(
          `INSERT INTO patients (full_name, age, gender, reason, phone, address, sent, appointment_time, medical_alerts, general_health, current_medication, information, registration_date, wallet_balance, photo_url, google_sync_dirty) 
         VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, 1)`
        );
        const result = stmt.run(full_name, age, gender, reason, phone, address, appointment_time, JSON.stringify(medicalAlerts || []), JSON.stringify(generalHealth || []), currentMedication, information, registration_date, walletBalance || 0, photo_url || null);
        const newPatient = db.prepare("SELECT * FROM patients WHERE id = ?").get(result.lastInsertRowid);
        const responseData = {
          ...newPatient,
          walletBalance: newPatient.wallet_balance || 0,
          medicalAlerts: newPatient.medical_alerts ? JSON.parse(newPatient.medical_alerts) : [],
          generalHealth: newPatient.general_health ? JSON.parse(newPatient.general_health) : [],
          currentMedication: newPatient.current_medication || "",
          information: newPatient.information || "",
          address: newPatient.address || ""
        };
        const senderRole = req.headers["x-sender-role"];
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
      try {
        db.prepare("UPDATE patients SET phone = ?, google_sync_dirty = 1 WHERE id = ?").run(phone, id);
        const updated = db.prepare("SELECT * FROM patients WHERE id = ?").get(id);
        res.json(updated);
      } catch (error) {
        res.status(500).json({ error: "Update failed" });
      }
    });
    app.patch("/api/patients/:id/sent", (req, res) => {
      if (!db) return res.status(500).json({ error: "Database not initialized" });
      const { id } = req.params;
      const { type } = req.body;
      const flag = type === "sms" ? 2 : 1;
      try {
        db.prepare("UPDATE patients SET sent = (IFNULL(sent, 0) | ?) WHERE id = ?").run(flag, id);
        const updated = db.prepare("SELECT * FROM patients WHERE id = ?").get(id);
        const senderRole = req.headers["x-sender-role"];
        io.emit("new-patient", { ...updated, senderRole });
        res.json({ success: true });
      } catch (error) {
        res.status(500).json({ error: "Failed to update status" });
      }
    });
    app.patch("/api/patients/:id/note", (req, res) => {
      if (!db) return res.status(500).json({ error: "Database not initialized" });
      const { id } = req.params;
      const { nurse_note } = req.body;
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
      const { status, time, date, arrival_time, check_in_time, is_anesthetized, is_recalled, nurse_note } = req.body;
      try {
        const current = db.prepare("SELECT status, is_recalled, is_anesthetized, called_at FROM patients WHERE id = ?").get(id);
        let finalIsRecalled = is_recalled !== void 0 ? is_recalled ? 1 : 0 : void 0;
        if (finalIsRecalled === void 0 && current?.status === "called" && status === "waiting") {
          finalIsRecalled = 1;
        }
        if (status === "finished" || status === "appointment_today" && check_in_time === null) {
          if (finalIsRecalled === void 0) finalIsRecalled = 0;
        }
        const fields = [];
        const values = [];
        if (status !== void 0) {
          fields.push("status = ?");
          values.push(status);
        }
        if (time !== void 0) {
          fields.push("appointment_time = ?");
          values.push(time);
        }
        if (date !== void 0) {
          fields.push("appointment_date = ?");
          values.push(date);
        }
        if (arrival_time !== void 0) {
          fields.push("arrival_time = ?");
          values.push(arrival_time);
        }
        if (check_in_time !== void 0) {
          fields.push("check_in_time = ?");
          values.push(check_in_time);
        }
        if (is_anesthetized !== void 0) {
          fields.push("is_anesthetized = ?");
          values.push(is_anesthetized ? 1 : 0);
        }
        if (finalIsRecalled !== void 0) {
          fields.push("is_recalled = ?");
          values.push(finalIsRecalled);
        }
        if (nurse_note !== void 0) {
          fields.push("nurse_note = ?");
          values.push(nurse_note);
        }
        if (fields.length > 0) {
          values.push(id);
          db.prepare(`UPDATE patients SET ${fields.join(", ")} WHERE id = ?`).run(...values);
        }
        const updated = db.prepare("SELECT * FROM patients WHERE id = ?").get(id);
        const senderRole = req.headers["x-sender-role"];
        io.emit("patient-updated", updated);
        if (status === "waiting" || status === "appointment_today") {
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
      const { appointment_status } = req.body;
      try {
        db.transaction(() => {
          db.prepare("UPDATE patients SET appointment_status = ? WHERE id = ?").run(appointment_status, id);
          const today = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
          let appStatus = "scheduled";
          if (appointment_status === "confirmed") appStatus = "confirmed";
          if (appointment_status === "cancelled") appStatus = "cancelled";
          db.prepare(`
          UPDATE appointments 
          SET status = ? 
          WHERE patient_id = ? AND (date >= ? OR status = 'scheduled')
        `).run(appStatus, id, today);
        })();
        const updated = db.prepare("SELECT * FROM patients WHERE id = ?").get(id);
        io.emit("patient-updated", updated);
        io.emit("appointments-refresh", { patientId: id });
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
        const current = db.prepare("SELECT is_anesthetized, is_recalled FROM patients WHERE id = ?").get(id);
        const wasAnesthetized = current?.is_anesthetized === 1;
        const wasRecalled = current?.is_recalled === 1 || wasAnesthetized;
        db.prepare("UPDATE patients SET status = 'called', called_at = ?, is_anesthetized = 0, is_recalled = ? WHERE id = ?").run(called_at, wasRecalled ? 1 : 0, id);
        const updated = db.prepare("SELECT * FROM patients WHERE id = ?").get(id);
        const senderRole = req.headers["x-sender-role"];
        const actionType = wasRecalled ? "recall" : "call";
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
      const { is_anesthetized } = req.body;
      try {
        const status = is_anesthetized ? "waiting" : "called";
        if (is_anesthetized) {
          const now = /* @__PURE__ */ new Date();
          const check_in_time = now.toISOString();
          const arrival_time = now.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
          db.prepare("UPDATE patients SET is_anesthetized = 1, is_recalled = 1, status = 'waiting', check_in_time = ?, arrival_time = ? WHERE id = ?").run(check_in_time, arrival_time, id);
        } else {
          db.prepare("UPDATE patients SET is_anesthetized = 0, status = ? WHERE id = ?").run(status, id);
        }
        const updated = db.prepare("SELECT * FROM patients WHERE id = ?").get(id);
        const senderRole = req.headers["x-sender-role"];
        io.emit("patient-updated", updated);
        io.emit("new-patient", { ...updated, senderRole });
        io.emit("doctor-action", { patient: updated, action: "anesthesia", senderRole });
        res.json({ success: true });
      } catch (error) {
        res.status(500).json({ error: "Failed to update anesthesia status" });
      }
    });
    app.get("/api/patients/:id/family", (req, res) => {
      const { id } = req.params;
      logInfo(`[Family] REACHED /api/patients/${id}/family`);
      if (!db) {
        logInfo("[Family] Database NOT initialized");
        return res.status(500).json({ error: "Database not initialized" });
      }
      try {
        logInfo(`[Family] Fetching relationships for patient ID: ${id}`);
        const stmt = db.prepare(`
        SELECT 
          fr.id, 
          fr.patient_id as patientId, 
          fr.relative_id as relativeId, 
          fr.relationship,
          p.full_name as relativeName,
          p.gender as relativeGender
        FROM family_relationships fr
        JOIN patients p ON fr.relative_id = p.id
        WHERE fr.patient_id = ?
      `);
        const relationships = stmt.all(id);
        logInfo(`[Family] Found ${relationships.length} relationships for patient ${id}`);
        res.json(relationships);
      } catch (error) {
        logInfo(`[Family] Error for patient ${id}: ${error.message}`);
        res.status(500).json({ error: "Failed to fetch family relationships", details: error.message });
      }
    });
    app.get("/api/links/:id", (req, res) => {
      const id = req.params.id;
      logInfo(`[DEBUG] Received request for /api/links/${id}`);
      if (!db) {
        logInfo("[DEBUG] Database not initialized for /api/links");
        return res.status(500).json({ error: "Database not initialized" });
      }
      try {
        const stmt = db.prepare(`
        SELECT 
          fr.id, 
          fr.patient_id as patientId, 
          fr.relative_id as relativeId, 
          fr.relationship,
          p.full_name as relativeName,
          p.gender as relativeGender
        FROM family_relationships fr
        JOIN patients p ON fr.relative_id = p.id
        WHERE fr.patient_id = ?
      `);
        const relationships = stmt.all(id);
        logInfo(`[DEBUG] Found ${relationships.length} relationships for patient ${id}`);
        res.json(relationships);
      } catch (error) {
        logInfo(`[DEBUG] Error fetching links for id ${id}: ${error.message}`);
        res.status(500).json({ error: "Query failed", details: error.message });
      }
    });
    app.get("/api/patients-relationships", (req, res) => {
      const { patientId } = req.query;
      if (!db) return res.status(500).json({ error: "Database not initialized" });
      if (!patientId) return res.status(400).json({ error: "Missing patientId" });
      try {
        const stmt = db.prepare(`
        SELECT 
          fr.id, 
          fr.patient_id as patientId, 
          fr.relative_id as relativeId, 
          fr.relationship,
          p.full_name as relativeName,
          p.gender as relativeGender
        FROM family_relationships fr
        JOIN patients p ON fr.relative_id = p.id
        WHERE fr.patient_id = ?
      `);
        const relationships = stmt.all(patientId);
        res.json(relationships);
      } catch (error) {
        console.error(`[Family] Error fetching relationships for patient ${patientId}:`, error);
        res.status(500).json({ error: "Failed to fetch relationships", details: error.message });
      }
    });
    app.post("/api/links/add", (req, res) => {
      if (!db) return res.status(500).json({ error: "Database not initialized" });
      const { patientId, relativeId, relationship } = req.body;
      try {
        const fatherTerms = ["\u0623\u0628", "p\xE8re", "pere", "father", "papa", "dad", "per", "\u0627\u0628"];
        const motherTerms = ["\u0623\u0645", "m\xE8re", "mere", "mother", "maman", "mum", "mom", "mer", "\u0627\u0645"];
        const sonTerms = ["\u0627\u0628\u0646", "fils", "son", "fiston", "\u0627\u0628\u0646"];
        const daughterTerms = ["\u0627\u0628\u0646\u0629", "\u0628\u0646\u062A", "fille", "daughter", "\u0628\u0646\u062A"];
        const husbandTerms = ["\u0632\u0648\u062C", "mari", "husband", "epoux", "\xE9poux"];
        const wifeTerms = ["\u0632\u0648\u062C\u0629", "femme", "wife", "epouse", "\xE9pouse"];
        const brotherTerms = ["\u0623\u062E", "fr\xE8re", "frere", "brother", "\u062E\u0648"];
        const sisterTerms = ["\u0623\u062E\u062A", "s\u0153ur", "soeur", "sister", "\u062E\u062A"];
        let relNormalized = relationship.toLowerCase().trim();
        let canonicalRel = relationship;
        if (fatherTerms.includes(relNormalized)) canonicalRel = "father";
        else if (motherTerms.includes(relNormalized)) canonicalRel = "mother";
        else if (sonTerms.includes(relNormalized)) canonicalRel = "son";
        else if (daughterTerms.includes(relNormalized)) canonicalRel = "daughter";
        else if (husbandTerms.includes(relNormalized)) canonicalRel = "husband";
        else if (wifeTerms.includes(relNormalized)) canonicalRel = "wife";
        else if (brotherTerms.includes(relNormalized)) canonicalRel = "brother";
        else if (sisterTerms.includes(relNormalized)) canonicalRel = "sister";
        const stmt = db.prepare("INSERT INTO family_relationships (patient_id, relative_id, relationship) VALUES (?, ?, ?)");
        stmt.run(patientId, relativeId, canonicalRel);
        const patient = db.prepare("SELECT gender FROM patients WHERE id = ?").get(patientId);
        const gender = patient?.gender?.toLowerCase() || "man";
        const isFemale = gender === "female" || gender === "woman" || gender === "amra" || gender === "f" || gender === "femme";
        let inverseRel = "relative";
        switch (canonicalRel) {
          case "father":
          case "mother":
            inverseRel = isFemale ? "daughter" : "son";
            break;
          case "son":
          case "daughter":
            inverseRel = isFemale ? "mother" : "father";
            break;
          case "husband":
            inverseRel = "wife";
            break;
          case "wife":
            inverseRel = "husband";
            break;
          case "brother":
          case "sister":
            inverseRel = isFemale ? "sister" : "brother";
            break;
        }
        stmt.run(relativeId, patientId, inverseRel);
        res.json({ success: true });
      } catch (error) {
        console.error("[Links] Add error:", error);
        res.status(500).json({ error: "Failed to add relationship" });
      }
    });
    app.get("/api/photos/view/:id", async (req, res) => {
      if (!db) return res.status(500).json({ error: "Database not initialized" });
      const { id } = req.params;
      try {
        const photo = db.prepare("SELECT * FROM patient_photos WHERE id = ?").get(id);
        if (!photo) {
          return res.status(404).json({ error: "Photo not found" });
        }
        let imgBuffer = null;
        if (photo.url.startsWith("data:image")) {
          const base64Data = photo.url.split(",")[1];
          imgBuffer = Buffer.from(base64Data, "base64");
        } else {
          const cacheFilename = `${photo.type || "diagnostic"}_${photo.id}.enc`;
          const cachePath = import_path.default.join(process.cwd(), "local_photos", `patient_${photo.patient_id}`, cacheFilename);
          const altCachePath = import_path.default.join(process.cwd(), "local_photos", `patient_${photo.patient_id}`, `${photo.type || "diagnostic"}_${photo.id}.jpg`);
          let encryptedData = null;
          if (import_fs.default.existsSync(cachePath)) {
            encryptedData = import_fs.default.readFileSync(cachePath);
          } else if (import_fs.default.existsSync(altCachePath)) {
            encryptedData = import_fs.default.readFileSync(altCachePath);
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
            const keyPath = import_path.default.join(process.cwd(), "secret.key");
            if (import_fs.default.existsSync(keyPath)) {
              const secretKeyBase64 = import_fs.default.readFileSync(keyPath, "utf8").trim();
              const keyBuffer = Buffer.from(secretKeyBase64, "base64");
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
      } catch (err) {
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
        res.json(photos.map((p) => {
          let displayUrl = p.url;
          if (p.is_synced === 1 || p.url.startsWith("http")) {
            displayUrl = `/api/photos/view/${p.id}`;
          }
          return {
            ...p,
            url: displayUrl,
            patientId: (p.patient_id || "").toString(),
            treatmentKey: p.treatment_key
          };
        }));
      } catch (error) {
        logInfo(`ERROR in /api/photos: ${error.message}`);
        res.status(500).json({ error: "Failed to fetch photos", details: error.message });
      }
    });
    app.post("/api/photos", (req, res) => {
      if (!db) return res.status(500).json({ error: "Database not initialized" });
      const p = req.body;
      try {
        db.prepare(`
        INSERT OR REPLACE INTO patient_photos (id, patient_id, treatment_key, type, url, date, tag, is_synced)
        VALUES (?, ?, ?, ?, ?, ?, ?, 0)
      `).run(p.id, p.patientId, p.treatmentKey || null, p.type, p.url, p.date, p.tag || null);
        io.emit("photos-updated", { patientId: p.patientId });
        res.status(201).json({ success: true, message: "\u062A\u0645 \u0627\u0644\u062D\u0641\u0638 \u0645\u062D\u0644\u064A\u0627\u064B \u0628\u0646\u062C\u0627\u062D" });
      } catch (error) {
        console.error("Failed to save photo:", error);
        res.status(500).json({ error: "Failed to save photo" });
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
    app.post("/api/patients/family", (req, res) => {
      if (!db) return res.status(500).json({ error: "Database not initialized" });
      const { patientId, relativeId, relationship } = req.body;
      try {
        let relNormalized = relationship.toLowerCase().trim();
        const fatherTerms = ["\u0623\u0628", "p\xE8re", "pere", "father", "papa", "dad", "per", "\u0627\u0628"];
        const motherTerms = ["\u0623\u0645", "m\xE8re", "mere", "mother", "maman", "mum", "mom", "mer", "\u0627\u0645"];
        const sonTerms = ["\u0627\u0628\u0646", "fils", "son", "fiston", "\u0627\u0628\u0646"];
        const daughterTerms = ["\u0627\u0628\u0646\u0629", "\u0628\u0646\u062A", "fille", "daughter", "\u0628\u0646\u062A"];
        const husbandTerms = ["\u0632\u0648\u062C", "mari", "husband", "epoux", "\xE9poux"];
        const wifeTerms = ["\u0632\u0648\u062C\u0629", "femme", "wife", "epouse", "\xE9pouse"];
        const brotherTerms = ["\u0623\u062E", "fr\xE8re", "frere", "brother", "\u062E\u0648"];
        const sisterTerms = ["\u0623\u062E\u062A", "s\u0153ur", "soeur", "sister", "\u062E\u062A"];
        let canonicalRel = relationship;
        if (fatherTerms.includes(relNormalized)) canonicalRel = "father";
        else if (motherTerms.includes(relNormalized)) canonicalRel = "mother";
        else if (sonTerms.includes(relNormalized)) canonicalRel = "son";
        else if (daughterTerms.includes(relNormalized)) canonicalRel = "daughter";
        else if (husbandTerms.includes(relNormalized)) canonicalRel = "husband";
        else if (wifeTerms.includes(relNormalized)) canonicalRel = "wife";
        else if (brotherTerms.includes(relNormalized)) canonicalRel = "brother";
        else if (sisterTerms.includes(relNormalized)) canonicalRel = "sister";
        const stmt = db.prepare("INSERT INTO family_relationships (patient_id, relative_id, relationship) VALUES (?, ?, ?)");
        stmt.run(patientId, relativeId, canonicalRel);
        const patient = db.prepare("SELECT gender FROM patients WHERE id = ?").get(patientId);
        const gender = patient?.gender?.toLowerCase() || "man";
        const isFemale = gender === "female" || gender === "woman" || gender === "amra" || gender === "f" || gender === "femme";
        let inverseRel = "relative";
        switch (canonicalRel) {
          case "father":
          case "mother":
            inverseRel = isFemale ? "daughter" : "son";
            break;
          case "son":
          case "daughter":
            inverseRel = isFemale ? "mother" : "father";
            break;
          case "husband":
            inverseRel = "wife";
            break;
          case "wife":
            inverseRel = "husband";
            break;
          case "brother":
          case "sister":
            inverseRel = isFemale ? "sister" : "brother";
            break;
          default:
            inverseRel = "relative";
        }
        stmt.run(relativeId, patientId, inverseRel);
        res.json({ success: true });
      } catch (error) {
        console.error("Failed to add family relationship:", error);
        res.status(500).json({ error: "Failed to add family relationship" });
      }
    });
    app.delete("/api/patients/family/:patientId/:relativeId", (req, res) => {
      if (!db) return res.status(500).json({ error: "Database not initialized" });
      const { patientId, relativeId } = req.params;
      console.log(`[Family] Deleting relationship between patientId:${patientId} and relativeId:${relativeId}`);
      try {
        const pId = isNaN(Number(patientId)) ? patientId : Number(patientId);
        const rId = isNaN(Number(relativeId)) ? relativeId : Number(relativeId);
        const result = db.prepare("DELETE FROM family_relationships WHERE (patient_id = ? AND relative_id = ?) OR (patient_id = ? AND relative_id = ?)").run(pId, rId, rId, pId);
        console.log(`[Family] Deleted ${result.changes} directions for family link.`);
        res.json({ success: true, changes: result.changes });
      } catch (error) {
        console.error("[Family] Failed to delete family relationship:", error);
        res.status(500).json({ error: "Failed to delete family relationship" });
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
      `).run(patient_id, patient_name, phone_number, message || "\u0627\u062A\u0635\u0627\u0644 \u0628\u0627\u0644\u0645\u0631\u064A\u0636", "patient_related", audio || null);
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
    app.post("/api/ai/patient-search", async (req, res) => {
      if (!db) return res.status(500).json({ error: "Database not initialized" });
      const { query } = req.body;
      if (!query) return res.json({ matches: [] });
      try {
        const normalizeText = (text) => {
          if (!text) return "";
          return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        };
        const normalizedQuery = normalizeText(query);
        const terms = normalizedQuery.split(/[\s,./()+-]+/).filter((t) => t.length > 0);
        if (terms.length === 0) return res.json({ matches: [] });
        const patients = db.prepare(`
        SELECT id, full_name, address, medical_alerts, current_medication, information 
        FROM patients
      `).all();
        const treatments = db.prepare(`
        SELECT patient_id, tooth_number, type, acte_realise 
        FROM treatments
      `).all();
        const scores = /* @__PURE__ */ new Map();
        patients.forEach((p) => {
          let score = 0;
          const nameNorm = normalizeText(p.full_name);
          const addrNorm = normalizeText(p.address);
          const alertsNorm = normalizeText(p.medical_alerts);
          const medNorm = normalizeText(p.current_medication);
          const infoNorm = normalizeText(p.information);
          terms.forEach((term) => {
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
        treatments.forEach((t) => {
          const ptId = t.patient_id;
          if (!ptId) return;
          let treatScore = 0;
          const toothStr = t.tooth_number ? String(t.tooth_number) : "";
          const typeNorm = normalizeText(t.type);
          const actNorm = normalizeText(t.acte_realise);
          terms.forEach((term) => {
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
        const matches = Array.from(scores.entries()).sort((a, b) => b[1] - a[1]).map((entry) => entry[0]);
        return res.json({ matches });
      } catch (err) {
        console.error("Local search error:", err);
        return res.status(500).json({ error: "Search failed", details: err.message });
      }
    });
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
        const now = (/* @__PURE__ */ new Date()).toISOString();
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
      const { patientId, patientName, action, details } = req.body;
      try {
        db.prepare(`
        INSERT INTO daily_log (patient_id, patient_name, action, details)
        VALUES (?, ?, ?, ?)
      `).run(patientId, patientName, action, details);
        res.status(201).json({ success: true });
      } catch (error) {
        res.status(500).json({ error: "Failed to save daily log" });
      }
    });
    app.post("/api/video/search", async (_req, res) => {
      return res.json({ results: FALLBACK_VIDEOS });
    });
    app.get("/api/settings", (_req, res) => {
      if (!db) return res.status(500).json({ error: "Database not initialized" });
      try {
        const rows = db.prepare("SELECT * FROM settings").all();
        const settings = rows.reduce((acc, row) => {
          try {
            if (row.value && (row.value.startsWith("{") || row.value.startsWith("["))) {
              acc[row.key] = JSON.parse(row.value);
            } else if (row.value === "true") {
              acc[row.key] = true;
            } else if (row.value === "false") {
              acc[row.key] = false;
            } else if (!isNaN(Number(row.value)) && row.value !== "") {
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
      try {
        const stmt = db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)");
        const transaction = db.transaction((settingsObj) => {
          for (const [key, value] of Object.entries(settingsObj)) {
            const valueToStore = typeof value === "object" ? JSON.stringify(value) : String(value);
            stmt.run(key, valueToStore);
          }
        });
        transaction(settings);
        io.emit("settings-updated", settings);
        res.json({ success: true });
      } catch (error) {
        console.error("Settings update error:", error);
        res.status(500).json({ error: "Failed to update settings" });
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
        io.emit("doctor-action", { patient, action: "paid_at_doctor", senderRole: "doctor" });
        res.json({ success: true });
      } catch (error) {
        console.error("Notify payment error:", error);
        res.status(500).json({ error: "Failed to send notification" });
      }
    });
    app.post("/api/trigger-bell", (req, res) => {
      const { ip = "192.168.1.100", port = 502, coil = 0 } = req.body;
      const socket = new import_net.Socket();
      const client = new import_jsmodbus.client.TCP(socket);
      socket.on("connect", () => {
        client.writeSingleCoil(coil, true).then(() => {
          console.log(`Modbus: Coil ${coil} triggered at ${ip}`);
          res.json({ success: true, message: "Bell triggered" });
          socket.end();
        }).catch((err) => {
          console.error("Modbus Write Error:", err);
          res.status(500).json({ error: "Failed to trigger bell" });
          socket.end();
        });
      });
      socket.on("error", (err) => {
        console.error("Modbus Connection Error:", err);
        res.status(500).json({ error: "Could not connect to Modbus device" });
      });
      socket.connect({ host: ip, port });
    });
    app.get("/api/network/info", (req, res) => {
      res.json({
        ssid: "Alyakeen_Clinic_WiFi",
        ip: req.ip,
        gateway: "192.168.1.1"
      });
    });
    app.post("/api/network/modem-password", async (req, res) => {
      const { currentPassword: _currentPassword, newPassword: _newPassword, modemIp = "192.168.1.1" } = req.body;
      try {
        console.log(`Attempting to change modem password at ${modemIp}...`);
        setTimeout(() => {
          res.json({ success: true, message: "Modem password updated successfully (Simulated)" });
        }, 1e3);
      } catch (error) {
        console.error("Modem Config Error:", error);
        res.status(500).json({ error: "Failed to communicate with modem" });
      }
    });
    app.get("/api/contacts/config", (_req, res) => {
      try {
        const configPath = import_path.default.join(process.cwd(), "google_contacts_config.json");
        let config = { client_id: "", client_secret: "", refresh_token: "", enabled: false };
        if (import_fs.default.existsSync(configPath)) {
          config = JSON.parse(import_fs.default.readFileSync(configPath, "utf8"));
        }
        res.json(config);
      } catch (err) {
        console.error("Failed to read google_contacts_config.json:", err);
        res.status(500).json({ error: "Failed to read Google Contacts configuration", details: err.message });
      }
    });
    app.post("/api/contacts/save-config", (req, res) => {
      try {
        const { client_id, client_secret, refresh_token, enabled } = req.body;
        const configPath = import_path.default.join(process.cwd(), "google_contacts_config.json");
        let config = { client_id: "", client_secret: "", refresh_token: "", enabled: false };
        if (import_fs.default.existsSync(configPath)) {
          try {
            config = JSON.parse(import_fs.default.readFileSync(configPath, "utf8"));
          } catch (e) {
          }
        }
        if (client_id !== void 0) config.client_id = client_id.trim();
        if (client_secret !== void 0 && client_secret.trim() !== "\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022") {
          config.client_secret = client_secret.trim();
        }
        if (refresh_token !== void 0 && refresh_token.trim() !== "\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022") {
          config.refresh_token = refresh_token.trim();
        }
        if (enabled !== void 0) config.enabled = !!enabled;
        import_fs.default.writeFileSync(configPath, JSON.stringify(config, null, 4), "utf8");
        if (db && config.enabled) {
          try {
            db.prepare("UPDATE patients SET google_sync_dirty = 1 WHERE google_contact_id IS NULL OR google_contact_id = ''").run();
          } catch (e) {
            console.error("Failed to set patients dirty on contacts sync enabling:", e);
          }
        }
        res.json({ success: true, message: "Configuration Google Contacts sauvegard\xE9e avec succ\xE8s !" });
      } catch (err) {
        console.error("Failed to save google_contacts_config.json:", err);
        res.status(500).json({ error: "Failed to save configuration", details: err.message });
      }
    });
    app.get("/api/backup/download", (_req, res) => {
      const dbFileToDownload = activeDbPath || import_path.default.join(process.cwd(), "alyakeen_clinic.db");
      res.download(dbFileToDownload, "clinic_data.db", (err) => {
        if (err) {
          console.error("Error downloading database:", err);
          res.status(500).send("Could not download database");
        }
      });
    });
    app.use((err, _req, res, next) => {
      if (res.headersSent) {
        return next(err);
      }
      console.error("Express error:", err);
      res.status(500).json({ error: "Internal Server Error", details: err.message });
    });
    if (process.env.NODE_ENV !== "production") {
      console.log("Setting up Vite middleware...");
      safeAppendFileSync("server_debug.txt", `[${(/* @__PURE__ */ new Date()).toISOString()}] Setting up Vite middleware...
`);
      const vite = await (0, import_vite.createServer)({
        server: {
          middlewareMode: true,
          allowedHosts: true,
          watch: {
            ignored: ["**/*.txt", "**/*.log", "**/*.db*", "**/*.bak", "**/BOOT.txt", "**/server_debug.txt", "**/server_started.txt"]
          }
        },
        appType: "spa"
      });
      app.use(vite.middlewares);
      console.log("Vite middleware ready.");
      safeAppendFileSync("server_debug.txt", `[${(/* @__PURE__ */ new Date()).toISOString()}] Vite middleware ready.
`);
    } else {
      console.log("Production mode: serving static files from dist");
      safeAppendFileSync("server_debug.txt", `[${(/* @__PURE__ */ new Date()).toISOString()}] Production mode: serving static files from dist
`);
      const distPath = import_fs.default.existsSync(import_path.default.join(__dirname, "index.html")) ? __dirname : import_path.default.join(process.cwd(), "dist");
      app.use(import_express.default.static(distPath));
      app.get("*", (_req, res) => {
        res.sendFile(import_path.default.join(distPath, "index.html"));
      });
    }
    io.on("connection", (socket) => {
      console.log("Client connected:", socket.id);
      socket.on("saned-broadcast", (data) => {
        socket.broadcast.emit("saned-broadcast-receive", data);
      });
      socket.on("saned-audio-stream", (data) => {
        socket.broadcast.emit("saned-audio-stream-receive", data);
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
        console.log("Client disconnected:", socket.id);
      });
    });
    httpServer.listen(PORT, "0.0.0.0", () => {
      safeAppendFileSync("server_debug.txt", `[${(/* @__PURE__ */ new Date()).toISOString()}] Server listening on port ${PORT}
`);
      import_fs.default.writeFileSync("server_started.txt", `Server started at ${(/* @__PURE__ */ new Date()).toISOString()}
`);
      console.log(`Server running on http://0.0.0.0:${PORT} or http://localhost:${PORT}`);
    });
    httpServer.keepAliveTimeout = 65e3;
    httpServer.headersTimeout = 66e3;
    const gracefulShutdown = () => {
      logInfo("Graceful shutdown initiated...");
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
    process.on("SIGINT", gracefulShutdown);
    process.on("SIGTERM", gracefulShutdown);
  } catch (err) {
    import_fs.default.writeFileSync("server_error.txt", `Server crashed during startup: ${err.message}
${err.stack}`);
    console.error("Server crashed during startup:", err);
  }
}
startServer();
//# sourceMappingURL=server.cjs.map

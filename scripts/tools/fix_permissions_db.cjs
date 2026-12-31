const fs = require('fs');
const path = require('path');

// 1. Update electron/main.cjs
const mainPath = path.join(__dirname, '../../electron/main.cjs');
let mainContent = fs.readFileSync(mainPath, 'utf8');

const oldStartBackend = `function startBackendServer() {
  const isDev = !app.isPackaged;
  const serverPath = isDev
    ? path.join(__dirname, "..", "dist", "server.cjs")
    : path.join(process.resourcesPath, "app.asar", "dist", "server.cjs");

  const cwd = isDev ? path.join(__dirname, "..") : process.resourcesPath;

  // Use Electron executable with ELECTRON_RUN_AS_NODE to execute the backend with Node.js
  serverProcess = spawn(process.execPath, [serverPath], {
    cwd: cwd,
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: "1",
      NODE_ENV: "production",
      PORT: String(PORT),
    },
    stdio: "inherit",
  });

  serverProcess.on("error", (err) => {
    console.error("Backend process error:", err);
  });
}`;

const newStartBackend = `function startBackendServer() {
  const isDev = !app.isPackaged;
  const serverPath = isDev
    ? path.join(__dirname, "..", "dist", "server.cjs")
    : path.join(process.resourcesPath, "app.asar", "dist", "server.cjs");

  const cwd = isDev ? path.join(__dirname, "..") : process.resourcesPath;

  const userDataPath = app.getPath("userData");
  const userDbPath = path.join(userDataPath, "alyakeen_clinic_final.db");

  if (!fs.existsSync(userDbPath)) {
    const seedCwd = path.join(cwd, "alyakeen_clinic_final.db");
    const seedRes = path.join(process.resourcesPath || "", "alyakeen_clinic_final.db");
    const seed = fs.existsSync(seedCwd) ? seedCwd : (fs.existsSync(seedRes) ? seedRes : null);
    if (seed) {
      try {
        fs.mkdirSync(userDataPath, { recursive: true });
        fs.copyFileSync(seed, userDbPath);
        console.log("Copied initial database to userData:", userDbPath);
      } catch (err) {
        console.error("Failed to copy seed database:", err);
      }
    }
  }

  // Use Electron executable with ELECTRON_RUN_AS_NODE to execute the backend with Node.js
  serverProcess = spawn(process.execPath, [serverPath], {
    cwd: cwd,
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: "1",
      NODE_ENV: "production",
      PORT: String(PORT),
      SANED_DATA_DIR: userDataPath,
      SANED_DB_PATH: userDbPath,
    },
    stdio: "inherit",
  });

  serverProcess.on("error", (err) => {
    console.error("Backend process error:", err);
  });
}`;

if (mainContent.includes(oldStartBackend)) {
  mainContent = mainContent.replace(oldStartBackend, newStartBackend);
  fs.writeFileSync(mainPath, mainContent, 'utf8');
  console.log('Successfully updated electron/main.cjs with AppData DB path');
} else {
  console.log('electron/main.cjs already updated or marker mismatch');
}

// 2. Update server.ts
const serverPath = path.join(__dirname, '../../server.ts');
let serverContent = fs.readFileSync(serverPath, 'utf8');

// Replace top logging definitions
const oldTopLog = `fs.appendFileSync("BOOT.txt", \`BOOT AT \${new Date().toISOString()}\\n\`);
console.log("SERVER SCRIPT BOOTING...");`;

const newTopLog = `function getSanedDataDir() {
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

safeAppendFileSync("BOOT.txt", \`BOOT AT \${new Date().toISOString()}\\n\`);
console.log("SERVER SCRIPT BOOTING...");`;

if (serverContent.includes(oldTopLog)) {
  serverContent = serverContent.replace(oldTopLog, newTopLog);
}

// Replace logInfo
const oldLogInfo = `const logInfo = (msg: string) => {
  const entry = \`[\${new Date().toISOString()}] \${msg}\\n\`;
  fs.appendFile("server_debug.txt", entry, () => {});
  console.log(entry.trim());
};`;

const newLogInfo = `const logInfo = (msg: string) => {
  const entry = \`[\${new Date().toISOString()}] \${msg}\\n\`;
  safeAppendFile("server_debug.txt", entry);
  console.log(entry.trim());
};`;

if (serverContent.includes(oldLogInfo)) {
  serverContent = serverContent.replace(oldLogInfo, newLogInfo);
}

// Replace uncaught handlers
serverContent = serverContent.replace(/fs\.appendFileSync\("server_error\.txt"/g, 'safeAppendFileSync("server_error.txt"');
serverContent = serverContent.replace(/fs\.appendFileSync\("server_debug\.txt"/g, 'safeAppendFileSync("server_debug.txt"');
serverContent = serverContent.replace(/fs\.appendFile\("access\.log"/g, 'safeAppendFile("access.log"');

// Replace DB path in startServer
const oldDbInit = `const finalDbPath = path.join(process.cwd(), "alyakeen_clinic_final.db");`;
const newDbInit = `function resolveDatabasePath() {
      if (process.env.SANED_DB_PATH) return process.env.SANED_DB_PATH;
      const appDataPath = path.join(SANED_DATA_DIR, "alyakeen_clinic_final.db");
      if (fs.existsSync(appDataPath)) return appDataPath;
      const seedCwd = path.join(process.cwd(), "alyakeen_clinic_final.db");
      const seedRes = path.join((process as any).resourcesPath || "", "alyakeen_clinic_final.db");
      const seed = fs.existsSync(seedCwd) ? seedCwd : (fs.existsSync(seedRes) ? seedRes : null);
      if (seed) {
        try {
          fs.copyFileSync(seed, appDataPath);
          return appDataPath;
        } catch (e) {}
      }
      return appDataPath;
    }
    const finalDbPath = resolveDatabasePath();`;

if (serverContent.includes(oldDbInit)) {
  serverContent = serverContent.replace(oldDbInit, newDbInit);
}

fs.writeFileSync(serverPath, serverContent, 'utf8');
console.log('Successfully updated server.ts with safe logging & AppData DB path');

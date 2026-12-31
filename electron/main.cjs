const { app, BrowserWindow, dialog, shell, ipcMain, screen } = require("electron");
const path = require("path");
const fs = require("fs");
const http = require("http");
const net = require("net");
const { spawn } = require("child_process");

let mainWindow = null;
let activePort = 3000;
let isFreshInstallBoot = false;
let userExitedFullscreen = false;
let applyTrueFullscreenFn = null;
let imeWorker = null;
let imeWorkerReqId = 0;
const imePendingReqs = new Map();
let imeStdoutBuffer = "";

// Setup persistent log file inside userData directory so users / developers can inspect errors
function getLogFilePath() {
  try {
    const userDataPath = app.getPath("userData");
    if (!fs.existsSync(userDataPath)) {
      fs.mkdirSync(userDataPath, { recursive: true });
    }
    return path.join(userDataPath, "app_debug.log");
  } catch (e) {
    return path.join(process.cwd(), "app_debug.log");
  }
}

function writeLog(message) {
  try {
    const logFile = getLogFilePath();
    const timestamp = new Date().toISOString();
    fs.appendFileSync(logFile, `[${timestamp}] ${message}\n`);
    console.log(`[ElectronLog] ${message}`);
  } catch (e) {}
}

// Global process error catching
process.on("uncaughtException", (error) => {
  writeLog(`FATAL uncaughtException: ${error?.stack || error}`);
  try {
    dialog.showErrorBox(
      "Erreur Critique Saned Clinic",
      `Une erreur inattendue est survenue lors de l'exécution :\n\n${error?.message || error}\n\nFichier journal: ${getLogFilePath()}`
    );
  } catch (e) {}
});

process.on("unhandledRejection", (reason) => {
  writeLog(`FATAL unhandledRejection: ${reason?.stack || reason}`);
});

// Single instance lock - prevent duplicate background instances from closing each other
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  writeLog("Another instance is already running. Quitting duplicate instance.");
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}

function getAvailablePort(startPort = 3000) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.unref();
    server.on("error", () => {
      resolve(getAvailablePort(startPort + 1));
    });
    server.listen(startPort, "127.0.0.1", () => {
      server.close(() => {
        resolve(startPort);
      });
    });
  });
}

function waitForServer(url, timeout = 25000) {
  const start = Date.now();
  writeLog(`Waiting for backend server at ${url}...`);
  return new Promise((resolve, reject) => {
    const check = () => {
      const req = http.get(url, (res) => {
        if (res.statusCode >= 200 && res.statusCode < 500) {
          writeLog(`Backend server responded successfully with status: ${res.statusCode}`);
          resolve(true);
        } else {
          setTimeout(check, 250);
        }
      });
      req.on("error", () => {
        if (Date.now() - start > timeout) {
          writeLog("Backend server startup timed out after 25s.");
          reject(new Error("Délai d'attente dépassé pour le démarrage du serveur interne."));
        } else {
          setTimeout(check, 250);
        }
      });
    };
    check();
  });
}

function findServerPath() {
  const candidatePaths = [
    // 1. Primary relative path from __dirname (works seamlessly in dev and inside app.asar/electron)
    path.join(__dirname, "..", "dist", "server.cjs"),
    // 2. Relative to app.getAppPath()
    ...(app.getAppPath ? [path.join(app.getAppPath(), "dist", "server.cjs")] : []),
    // 3. Asar path under process.resourcesPath
    path.join(process.resourcesPath || "", "app.asar", "dist", "server.cjs"),
    // 4. Unpacked path under process.resourcesPath
    path.join(process.resourcesPath || "", "app", "dist", "server.cjs"),
    // 5. Direct path under process.resourcesPath
    path.join(process.resourcesPath || "", "dist", "server.cjs"),
  ];

  for (const candidate of candidatePaths) {
    try {
      if (candidate && fs.existsSync(candidate)) {
        return candidate;
      }
    } catch (e) {
      // ignore
    }
  }

  // Fallback to relative path or require.resolve
  try {
    return require.resolve("../dist/server.cjs");
  } catch (e) {
    return path.join(__dirname, "..", "dist", "server.cjs");
  }
}

function computeInstallSignature() {
  const parts = [];
  const candidates = [
    process.execPath,
    path.join(process.resourcesPath || "", "app.asar"),
    path.join(__dirname, "main.cjs"),
  ];
  for (const target of candidates) {
    try {
      if (target && fs.existsSync(target)) {
        const st = fs.statSync(target);
        parts.push(`${path.basename(target)}:${Math.floor(st.mtimeMs)}:${st.size}`);
      }
    } catch (e) {}
  }
  parts.push(`v:${app.getVersion ? app.getVersion() : "1.0.0"}`);
  return parts.join("|");
}

function startBackendServer(port) {
  const serverPath = findServerPath();
  writeLog(`Initializing backend server from path: ${serverPath}`);

  const userDataPath = app.getPath("userData");
  try {
    if (!fs.existsSync(userDataPath)) {
      fs.mkdirSync(userDataPath, { recursive: true });
    }
  } catch (err) {
    writeLog(`Failed to create userData directory: ${err}`);
  }

  const userDbPath = path.join(userDataPath, "alyakeen_clinic_final.db");
  const isFreshDatabase = !fs.existsSync(userDbPath);

  const installStatePath = path.join(userDataPath, "install_state.json");
  const currentSignature = computeInstallSignature();
  let savedInstallState = null;
  try {
    if (fs.existsSync(installStatePath)) {
      savedInstallState = JSON.parse(fs.readFileSync(installStatePath, "utf-8"));
    }
  } catch (e) {
    savedInstallState = null;
  }

  const signatureChanged =
    !savedInstallState || savedInstallState.signature !== currentSignature;
  isFreshInstallBoot = Boolean(signatureChanged || isFreshDatabase);
  const installEpoch = isFreshInstallBoot
    ? String(Date.now())
    : String(savedInstallState?.freshInstallEpoch || Date.now());

  if (isFreshInstallBoot || !savedInstallState?.freshInstallEpoch) {
    try {
      fs.writeFileSync(
        installStatePath,
        JSON.stringify(
          {
            signature: currentSignature,
            freshInstallEpoch: installEpoch,
            updatedAt: new Date().toISOString(),
          },
          null,
          2
        )
      );
      writeLog(
        `Detected fresh installation/reinstall (signatureChanged=${signatureChanged}, freshDb=${isFreshDatabase}). Epoch=${installEpoch}`
      );
    } catch (err) {
      writeLog(`Failed to write install_state.json: ${err}`);
    }
  }

  if (isFreshDatabase) {
    const possibleSeeds = [
      path.join(process.resourcesPath || "", "alyakeen_clinic_final.db"),
      path.join(process.cwd(), "alyakeen_clinic_final.db"),
      path.join(__dirname, "..", "alyakeen_clinic_final.db"),
      path.join(app.getAppPath ? app.getAppPath() : "", "alyakeen_clinic_final.db"),
    ];

    for (const seed of possibleSeeds) {
      if (seed && fs.existsSync(seed)) {
        try {
          fs.copyFileSync(seed, userDbPath);
          writeLog(`Copied initial seed database to userData: ${userDbPath}`);
          break;
        } catch (err) {
          writeLog(`Failed to copy seed database from ${seed}: ${err}`);
        }
      }
    }
  }

  process.env.NODE_ENV = "production";
  process.env.PORT = String(port);
  process.env.SANED_DATA_DIR = userDataPath;
  process.env.SANED_DB_PATH = userDbPath;
  process.env.SANED_FRESH_INSTALL = isFreshInstallBoot ? "1" : "0";
  process.env.SANED_INSTALL_EPOCH = installEpoch;

  try {
    // Run backend in-process inside Electron's main process
    try {
      require(serverPath);
    } catch (reqErr) {
      const fallbackPath = path.join(__dirname, "..", "dist", "server.cjs");
      if (reqErr.code === "MODULE_NOT_FOUND" && serverPath !== fallbackPath) {
        writeLog(`Initial path failed, trying fallback: ${fallbackPath}`);
        require(fallbackPath);
      } else {
        throw reqErr;
      }
    }
    writeLog(`Backend server script loaded on port ${port}`);
  } catch (err) {
    writeLog(`CRITICAL error loading backend server script: ${err?.stack || err}`);
    throw new Error(`Échec du chargement du serveur interne (${err.message})`);
  }
}

function createWindow(port) {
  writeLog(`Creating application window for port ${port}...`);

  const { Menu } = require("electron");
  Menu.setApplicationMenu(null);

  const primaryDisplay = screen.getPrimaryDisplay();
  const fullBounds = primaryDisplay.bounds;
  userExitedFullscreen = false;

  mainWindow = new BrowserWindow({
    x: fullBounds.x,
    y: fullBounds.y,
    width: fullBounds.width,
    height: fullBounds.height,
    minWidth: 1024,
    minHeight: 700,
    frame: false, // Supprime définitivement la barre de titre blanche Windows en haut
    show: false, // Show gracefully once ready to avoid black screen flash
    autoHideMenuBar: true,
    fullscreen: true, // Lance automatiquement en plein écran immersif (masque la barre des tâches Windows)
    fullscreenable: true,
    resizable: true,
    title: "Saned Clinic",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      nodeIntegration: false,
      contextIsolation: true,
      plugins: true,
    },
  });

  const applyTrueFullscreen = () => {
    if (!mainWindow || mainWindow.isDestroyed() || userExitedFullscreen || mainWindow.isMinimized()) {
      return;
    }
    const display = screen.getDisplayMatching(mainWindow.getBounds()) || screen.getPrimaryDisplay();
    const bounds = display.bounds;

    if (!mainWindow.isFullScreen()) {
      mainWindow.setFullScreen(true);
    }

    if (process.platform === "win32") {
      // Sur Windows, force la fenêtre à couvrir toute la surface de l'écran (y compris la barre des tâches)
      const currentBounds = mainWindow.getBounds();
      if (
        currentBounds.x !== bounds.x ||
        currentBounds.y !== bounds.y ||
        currentBounds.width !== bounds.width ||
        currentBounds.height !== bounds.height
      ) {
        mainWindow.setBounds(bounds);
      }
      mainWindow.setAlwaysOnTop(true, "screen-saver");
      setTimeout(() => {
        if (mainWindow && !mainWindow.isDestroyed() && !userExitedFullscreen) {
          mainWindow.setAlwaysOnTop(false);
        }
      }, 250);
    }
  };
  applyTrueFullscreenFn = applyTrueFullscreen;

  // Reveal window smoothly first, then enforce true fullscreen so Windows hides the taskbar
  mainWindow.once("ready-to-show", () => {
    writeLog("Main window ready-to-show event fired. Displaying window in fullscreen mode.");
    mainWindow.show();
    mainWindow.focus();
    applyTrueFullscreen();
    setTimeout(applyTrueFullscreen, 150);
  });

  mainWindow.on("restore", () => {
    setTimeout(applyTrueFullscreen, 150);
  });

  mainWindow.webContents.on("did-finish-load", () => {
    applyTrueFullscreen();
  });

  const appUrl = isFreshInstallBoot
    ? `http://localhost:${port}?resetSimulator=1`
    : `http://localhost:${port}`;
  writeLog(`Loading URL: ${appUrl}`);
  mainWindow.loadURL(appUrl);

  mainWindow.webContents.on("did-fail-load", (event, errorCode, errorDescription, validatedURL) => {
    writeLog(`Page load failed: code=${errorCode}, desc=${errorDescription}, url=${validatedURL}`);
    // If backend was still starting, retry after a short delay
    setTimeout(() => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        writeLog("Retrying page load...");
        mainWindow.loadURL(appUrl);
      }
    }, 1000);
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });

  mainWindow.on("enter-full-screen", () => {
    if (mainWindow && mainWindow.webContents) {
      mainWindow.webContents.send("fullscreen-change", true);
    }
  });

  mainWindow.on("leave-full-screen", () => {
    if (mainWindow && mainWindow.webContents) {
      mainWindow.webContents.send("fullscreen-change", false);
    }
  });

  mainWindow.on("closed", () => {
    writeLog("Main window closed.");
    mainWindow = null;
  });
}

// IPC Handlers for window controls (Minimize, Maximize, Fullscreen) from inside the React app
ipcMain.handle("minimize-window", () => {
  if (mainWindow) {
    writeLog("IPC minimize-window invoked.");
    mainWindow.minimize();
    return true;
  }
  return false;
});

ipcMain.handle("maximize-window", () => {
  if (mainWindow) {
    writeLog("IPC maximize-window invoked.");
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
    return mainWindow.isMaximized();
  }
  return false;
});

ipcMain.handle("is-maximized", () => {
  if (mainWindow) {
    return mainWindow.isMaximized();
  }
  return false;
});

ipcMain.handle("toggle-fullscreen", () => {
  if (mainWindow) {
    const isFs = mainWindow.isFullScreen();
    if (isFs) {
      userExitedFullscreen = true;
      mainWindow.setFullScreen(false);
    } else {
      userExitedFullscreen = false;
      if (applyTrueFullscreenFn) {
        applyTrueFullscreenFn();
      } else {
        mainWindow.setFullScreen(true);
      }
    }
    return !isFs;
  }
  return false;
});

ipcMain.handle("is-fullscreen", () => {
  if (mainWindow) {
    return mainWindow.isFullScreen();
  }
  return false;
});

ipcMain.handle("close-window", () => {
  writeLog("IPC close-window invoked.");
  if (mainWindow) {
    mainWindow.close();
    return true;
  }
  app.quit();
  return true;
});

function getMediaFoldersConfigPath() {
  return path.join(app.getPath("userData"), "media_folders.json");
}

function getSavedMediaFolder(key) {
  try {
    const cfgPath = getMediaFoldersConfigPath();
    if (fs.existsSync(cfgPath)) {
      const data = JSON.parse(fs.readFileSync(cfgPath, "utf-8"));
      const savedDir = data && typeof data === "object" ? data[key] : null;
      if (savedDir && typeof savedDir === "string" && fs.existsSync(savedDir)) {
        return savedDir;
      }
    }
  } catch (e) {}
  try {
    return app.getPath("pictures");
  } catch (e) {
    return undefined;
  }
}

function saveMediaFolder(key, dirPath) {
  try {
    if (!dirPath || !fs.existsSync(dirPath)) return;
    const cfgPath = getMediaFoldersConfigPath();
    let data = {};
    if (fs.existsSync(cfgPath)) {
      try {
        data = JSON.parse(fs.readFileSync(cfgPath, "utf-8")) || {};
      } catch (e) {
        data = {};
      }
    }
    data[key] = dirPath;
    fs.writeFileSync(cfgPath, JSON.stringify(data, null, 2), "utf-8");
  } catch (e) {
    writeLog(`Failed to save media folder for ${key}: ${e?.message || e}`);
  }
}

ipcMain.handle("pick-media-files", async (_event, options) => {
  try {
    const {
      key = "photos",
      title = "Sélectionner des images",
      multiple = true,
    } = options || {};

    const defaultPath = getSavedMediaFolder(key);
    const result = await dialog.showOpenDialog(mainWindow || undefined, {
      title,
      defaultPath,
      properties: ["openFile", ...(multiple ? ["multiSelections"] : [])],
      filters: [
        {
          name: "Images",
          extensions: ["jpg", "jpeg", "png", "webp", "bmp", "gif", "tif", "tiff", "heic", "heif"],
        },
      ],
    });

    if (result.canceled || !result.filePaths || result.filePaths.length === 0) {
      return { canceled: true, dataUrls: [] };
    }

    saveMediaFolder(key, path.dirname(result.filePaths[0]));

    const mimeMap = {
      ".jpg": "image/jpeg",
      ".jpeg": "image/jpeg",
      ".png": "image/png",
      ".webp": "image/webp",
      ".bmp": "image/bmp",
      ".gif": "image/gif",
      ".tif": "image/tiff",
      ".tiff": "image/tiff",
      ".heic": "image/heic",
      ".heif": "image/heif",
    };

    const dataUrls = [];
    for (const filePath of result.filePaths) {
      try {
        const ext = path.extname(filePath).toLowerCase();
        const mime = mimeMap[ext] || "image/jpeg";
        const base64 = fs.readFileSync(filePath).toString("base64");
        dataUrls.push(`data:${mime};base64,${base64}`);
      } catch (readErr) {
        writeLog(`Failed to read selected media file ${filePath}: ${readErr?.message || readErr}`);
      }
    }

    return { canceled: false, dataUrls };
  } catch (err) {
    writeLog(`pick-media-files error: ${err?.message || err}`);
    return { canceled: true, dataUrls: [], error: err?.message || String(err) };
  }
});

function getMainWindowHwndString() {
  if (!mainWindow || mainWindow.isDestroyed()) return "0";
  try {
    const buf = mainWindow.getNativeWindowHandle();
    if (buf.length >= 8) {
      return buf.readBigInt64LE(0).toString();
    }
    return String(buf.readInt32LE(0));
  } catch (e) {
    return "0";
  }
}

function ensureWin32ImeWorker() {
  if (process.platform !== "win32") return null;
  if (imeWorker && !imeWorker.killed) return imeWorker;

  try {
    const ps = spawn(
      "powershell.exe",
      ["-NoLogo", "-NoProfile", "-NonInteractive", "-WindowStyle", "Hidden", "-Command", "-"],
      { windowsHide: true, stdio: ["pipe", "pipe", "pipe"] }
    );

    const initScript = `
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;

public class Win32ImeHelper {
  [DllImport("user32.dll")]
  public static extern IntPtr GetKeyboardLayout(uint idThread);

  [DllImport("user32.dll")]
  public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);

  [DllImport("user32.dll")]
  public static extern int GetKeyboardLayoutList(int nBuff, [Out] IntPtr[] lpList);

  [DllImport("user32.dll")]
  public static extern bool PostMessage(IntPtr hWnd, uint Msg, IntPtr wParam, IntPtr lParam);

  [DllImport("user32.dll")]
  public static extern IntPtr GetForegroundWindow();

  [StructLayout(LayoutKind.Sequential)]
  public struct GUITHREADINFO {
    public int cbSize;
    public int flags;
    public IntPtr hwndActive;
    public IntPtr hwndFocus;
    public IntPtr hwndCapture;
    public IntPtr hwndMenuOwner;
    public IntPtr hwndMoveSize;
    public IntPtr hwndCaret;
    public int rcCaretLeft;
    public int rcCaretTop;
    public int rcCaretRight;
    public int rcCaretBottom;
  }

  [DllImport("user32.dll")]
  public static extern bool GetGUIThreadInfo(uint idThread, ref GUITHREADINFO lpgui);

  private static uint GetPrimaryLang(IntPtr hkl) {
    long val = hkl.ToInt64();
    uint langId = (uint)(val & 0xFFFF);
    return langId & 0x3FF;
  }

  private static string LangCodeFromPrimary(uint primary) {
    if (primary == 0x01) return "ar";
    if (primary == 0x0C) return "fr";
    if (primary == 0x09) return "en";
    return "";
  }

  public static string GetLang(long hwndLong) {
    IntPtr hwnd = new IntPtr(hwndLong);
    if (hwnd == IntPtr.Zero) hwnd = GetForegroundWindow();
    if (hwnd == IntPtr.Zero) return "";
    uint pid;
    uint tid = GetWindowThreadProcessId(hwnd, out pid);
    IntPtr hkl = GetKeyboardLayout(tid);
    return LangCodeFromPrimary(GetPrimaryLang(hkl));
  }

  public static bool SetLang(long hwndLong, string target) {
    IntPtr hwnd = new IntPtr(hwndLong);
    if (hwnd == IntPtr.Zero) hwnd = GetForegroundWindow();
    if (hwnd == IntPtr.Zero) return false;

    uint pid;
    uint tid = GetWindowThreadProcessId(hwnd, out pid);
    IntPtr currentHkl = GetKeyboardLayout(tid);
    if (LangCodeFromPrimary(GetPrimaryLang(currentHkl)) == target) {
      return true;
    }

    uint targetPrimary = target == "ar" ? 0x01u : (target == "fr" ? 0x0Cu : (target == "en" ? 0x09u : 0u));
    if (targetPrimary == 0u) return false;

    int count = GetKeyboardLayoutList(0, null);
    if (count <= 0) return false;
    IntPtr[] list = new IntPtr[count];
    GetKeyboardLayoutList(count, list);

    IntPtr foundHkl = IntPtr.Zero;
    foreach (IntPtr hkl in list) {
      if (GetPrimaryLang(hkl) == targetPrimary) {
        foundHkl = hkl;
        break;
      }
    }
    if (foundHkl == IntPtr.Zero) return false;

    const uint WM_INPUTLANGCHANGEREQUEST = 0x0050;
    PostMessage(hwnd, WM_INPUTLANGCHANGEREQUEST, IntPtr.Zero, foundHkl);

    GUITHREADINFO info = new GUITHREADINFO();
    info.cbSize = Marshal.SizeOf(typeof(GUITHREADINFO));
    if (GetGUIThreadInfo(tid, ref info) && info.hwndFocus != IntPtr.Zero && info.hwndFocus != hwnd) {
      PostMessage(info.hwndFocus, WM_INPUTLANGCHANGEREQUEST, IntPtr.Zero, foundHkl);
    }
    return true;
  }
}
"@
while ($null -ne ($line = [Console]::In.ReadLine())) {
  try {
    $parts = $line.Split('|')
    if ($parts.Length -ge 3) {
      $reqId = $parts[0]
      $cmd = $parts[1]
      $hwnd = [Int64]$parts[2]
      if ($cmd -eq 'get') {
        $res = [Win32ImeHelper]::GetLang($hwnd)
        [Console]::Out.WriteLine("$reqId|$res")
      } elseif ($cmd -eq 'set' -and $parts.Length -ge 4) {
        $target = $parts[3]
        $ok = [Win32ImeHelper]::SetLang($hwnd, $target)
        [Console]::Out.WriteLine("$reqId|$ok")
      }
      [Console]::Out.Flush()
    }
  } catch {
    [Console]::Out.WriteLine("$($parts[0])|err")
    [Console]::Out.Flush()
  }
}
`;

    imeStdoutBuffer = "";
    ps.stdout.on("data", (chunk) => {
      imeStdoutBuffer += chunk.toString("utf8");
      let newlineIdx;
      while ((newlineIdx = imeStdoutBuffer.indexOf("\n")) !== -1) {
        const line = imeStdoutBuffer.slice(0, newlineIdx).trim();
        imeStdoutBuffer = imeStdoutBuffer.slice(newlineIdx + 1);
        const sep = line.indexOf("|");
        if (sep !== -1) {
          const reqId = line.slice(0, sep);
          const payload = line.slice(sep + 1);
          const pending = imePendingReqs.get(reqId);
          if (pending) {
            clearTimeout(pending.timer);
            imePendingReqs.delete(reqId);
            pending.resolve(payload);
          }
        }
      }
    });

    ps.on("exit", () => {
      imeWorker = null;
      for (const [, pending] of imePendingReqs) {
        clearTimeout(pending.timer);
        pending.resolve("");
      }
      imePendingReqs.clear();
    });

    ps.stdin.write(initScript + "\n");
    imeWorker = ps;
    return imeWorker;
  } catch (err) {
    writeLog(`Failed to spawn Win32 IME worker: ${err?.message || err}`);
    return null;
  }
}

function sendWin32ImeCommand(cmd, extra = "") {
  return new Promise((resolve) => {
    const worker = ensureWin32ImeWorker();
    if (!worker || !worker.stdin.writable) {
      resolve("");
      return;
    }
    const reqId = String(++imeWorkerReqId);
    const hwndStr = getMainWindowHwndString();
    const timer = setTimeout(() => {
      imePendingReqs.delete(reqId);
      resolve("");
    }, 800);
    imePendingReqs.set(reqId, { resolve, timer });
    const line = extra ? `${reqId}|${cmd}|${hwndStr}|${extra}\n` : `${reqId}|${cmd}|${hwndStr}\n`;
    worker.stdin.write(line);
  });
}

ipcMain.handle("get-input-language", async () => {
  if (process.platform !== "win32") return "";
  return await sendWin32ImeCommand("get");
});

ipcMain.handle("set-input-language", async (_event, targetLang) => {
  if (process.platform !== "win32") return false;
  if (targetLang !== "ar" && targetLang !== "fr" && targetLang !== "en") return false;
  const res = await sendWin32ImeCommand("set", targetLang);
  return res === "True" || res === "true";
});

// IPC Handler for printing with native OS Print dialog or direct silent printing
ipcMain.handle("print-document", async (event, data) => {
  const { html, title, silent, format, orientation, pageSize, landscape } = 
    typeof data === "string" ? { html: data, title: "Impression", silent: false } : (data || {});
  
  const reqFormat = (format || pageSize || "A5").toString().toUpperCase();
  const targetPageSize = reqFormat === "A4" ? "A4" : "A5";
  const isLandscape = typeof landscape === "boolean" ? landscape : (orientation === "landscape");

  writeLog(`IPC print-document invoked. silent=${Boolean(silent)}, pageSize=${targetPageSize}, landscape=${isLandscape}`);
  try {
    const tempDir = app.getPath("temp");
    const tempPrintFile = path.join(
      tempDir,
      `saned_print_${Date.now()}_${Math.random().toString(36).substring(7)}.html`
    );
    fs.writeFileSync(tempPrintFile, html, "utf-8");

    const printWindow = new BrowserWindow({
      show: false,
      width: targetPageSize === "A5" ? (isLandscape ? 794 : 559) : (isLandscape ? 1123 : 794),
      height: targetPageSize === "A5" ? (isLandscape ? 559 : 794) : (isLandscape ? 794 : 1123),
      title: title || "Impression",
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
      },
    });

    await printWindow.loadFile(tempPrintFile);

    return new Promise((resolve) => {
      // silent: true prints directly to default printer without showing dialog
      // silent: false opens the native OS printer options dialog
      printWindow.webContents.print(
        {
          silent: Boolean(silent),
          printBackground: true,
          color: true,
          pageSize: targetPageSize, // Forces A5 or A4 explicitly on the printer driver
          landscape: isLandscape,
          margins: {
            marginType: "none",
          },
        },
        (success, failureReason) => {
          writeLog(`Print finished: success=${success}, reason=${failureReason}`);
          try {
            printWindow.close();
          } catch (e) {}
          try {
            if (fs.existsSync(tempPrintFile)) {
              fs.unlinkSync(tempPrintFile);
            }
          } catch (e) {}
          resolve({ success, failureReason });
        }
      );
    });
  } catch (error) {
    writeLog(`Print error: ${error?.message || error}`);
    return { success: false, failureReason: error?.message };
  }
});

// IPC Handler to open generated PDF directly in Google Chrome without address bar
ipcMain.handle("open-pdf-system", async (event, data) => {
  try {
    const { base64, filename } = data || {};
    if (!base64) return { success: false, error: "No base64 data provided" };
    const tempDir = app.getPath("temp");
    const safeName = filename || `document_${Date.now()}.pdf`;
    const tempPdfFile = path.join(tempDir, safeName);
    const buffer = Buffer.from(base64, "base64");
    fs.writeFileSync(tempPdfFile, buffer);
    writeLog(`Opening PDF file in system (Google Chrome without address bar): ${tempPdfFile}`);

    // Check if Google Chrome or Microsoft Edge exists on Windows to launch in app mode without address bar
    if (process.platform === "win32") {
      const child_process = require("child_process");
      const possibleBrowserPaths = [
        // 1. Google Chrome
        path.join(process.env["ProgramFiles"] || "C:\\Program Files", "Google\\Chrome\\Application\\chrome.exe"),
        path.join(process.env["ProgramFiles(x86)"] || "C:\\Program Files (x86)", "Google\\Chrome\\Application\\chrome.exe"),
        path.join(process.env["LOCALAPPDATA"] || "", "Google\\Chrome\\Application\\chrome.exe"),
        // 2. Microsoft Edge (préinstallé sur 100% de Windows 10/11, compatible mode --app sans barre d'adresse)
        path.join(process.env["ProgramFiles(x86)"] || "C:\\Program Files (x86)", "Microsoft\\Edge\\Application\\msedge.exe"),
        path.join(process.env["ProgramFiles"] || "C:\\Program Files", "Microsoft\\Edge\\Application\\msedge.exe"),
        path.join(process.env["LOCALAPPDATA"] || "", "Microsoft\\Edge\\Application\\msedge.exe"),
      ];

      for (const browserPath of possibleBrowserPaths) {
        if (browserPath && fs.existsSync(browserPath)) {
          try {
            writeLog(`Launching standalone browser app window without address bar: ${browserPath}`);
            const child = child_process.spawn(
              browserPath,
              ["--new-window", `--app=file://${tempPdfFile}`],
              { detached: true, stdio: "ignore" }
            );
            child.unref();
            return { success: true, path: tempPdfFile };
          } catch (spawnErr) {
            writeLog(`Failed spawning browser executable: ${spawnErr?.message}`);
          }
        }
      }
    }

    // Clean BrowserWindow fallback: open a dedicated viewer window with no address bar
    try {
      const pdfWin = new BrowserWindow({
        width: 1150,
        height: 900,
        autoHideMenuBar: true,
        title: safeName.replace(/\.pdf$/i, "").replace(/_/g, " "),
        webPreferences: {
          nodeIntegration: false,
          contextIsolation: true,
          plugins: true,
        },
      });
      pdfWin.setMenuBarVisibility(false);
      pdfWin.loadURL(`file://${tempPdfFile}`);
      return { success: true, path: tempPdfFile };
    } catch (winErr) {
      writeLog(`Could not open BrowserWindow for PDF: ${winErr}`);
    }

    const openErr = await shell.openPath(tempPdfFile);
    if (openErr) {
      writeLog(`shell.openPath error: ${openErr}`);
      return { success: false, error: openErr };
    }
    return { success: true, path: tempPdfFile };
  } catch (err) {
    writeLog(`Error in open-pdf-system: ${err?.message || err}`);
    return { success: false, error: err?.message };
  }
});

app.whenReady().then(async () => {
  writeLog("app.whenReady fired.");
  try {
    activePort = await getAvailablePort(process.env.PORT ? parseInt(process.env.PORT, 10) : 3000);
    writeLog(`Selected available port: ${activePort}`);
    startBackendServer(activePort);
    await waitForServer(`http://127.0.0.1:${activePort}`);
    createWindow(activePort);
    ensureWin32ImeWorker();
  } catch (err) {
    writeLog(`STARTUP ERROR: ${err?.stack || err}`);
    dialog.showErrorBox(
      "Erreur de démarrage Saned Clinic",
      `Impossible de démarrer l'application locale :\n\n${err.message}\n\nConsultez le fichier journal :\n${getLogFilePath()}`
    );
    app.quit();
  }
});

app.on("before-quit", () => {
  if (imeWorker && !imeWorker.killed) {
    try {
      imeWorker.kill();
    } catch (e) {}
    imeWorker = null;
  }
});

app.on("window-all-closed", () => {
  writeLog("All windows closed event.");
  if (process.platform !== "darwin") {
    app.quit();
  }
});

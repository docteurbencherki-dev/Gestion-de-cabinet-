const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electronAPI", {
  isElectron: true,
  platform: process.platform,
  minimizeWindow: () => ipcRenderer.invoke("minimize-window"),
  maximizeWindow: () => ipcRenderer.invoke("maximize-window"),
  isMaximized: () => ipcRenderer.invoke("is-maximized"),
  toggleFullscreen: () => ipcRenderer.invoke("toggle-fullscreen"),
  isFullscreen: () => ipcRenderer.invoke("is-fullscreen"),
  closeWindow: () => ipcRenderer.invoke("close-window"),
  onFullscreenChange: (callback) => {
    const subscription = (_event, isFs) => callback(isFs);
    ipcRenderer.on("fullscreen-change", subscription);
    return () => ipcRenderer.removeListener("fullscreen-change", subscription);
  },
  printDocument: (data) => ipcRenderer.invoke("print-document", data),
  openPdfSystem: (data) => ipcRenderer.invoke("open-pdf-system", data),
  pickMediaFiles: (options) => ipcRenderer.invoke("pick-media-files", options),
  getInputLanguage: () => ipcRenderer.invoke("get-input-language"),
  setInputLanguage: (lang) => ipcRenderer.invoke("set-input-language", lang),
});

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  appVersion: process.env.npm_package_version,
  
  // Content Pack functions
  selectFolder: () => ipcRenderer.invoke('select-folder'),
  fileExists: (path) => ipcRenderer.invoke('file-exists', path),
  readFile: (path) => ipcRenderer.invoke('read-file', path),
  listDirectory: (path) => ipcRenderer.invoke('list-directory', path),
  
  // Window controls
  reloadWindow: () => ipcRenderer.invoke('reload-window'),
  toggleDevTools: () => ipcRenderer.invoke('toggle-devtools'),
  
  // Check if running in Electron
  isElectron: true
});

const { app, BrowserWindow, ipcMain, dialog, protocol, Menu } = require('electron');
const path = require('path');
const fs = require('fs');

// Remove the menu bar completely before any window is created
Menu.setApplicationMenu(null);

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 720,
    minWidth: 800,
    minHeight: 600,
    backgroundColor: '#2c2c36',
    autoHideMenuBar: true,
    icon: path.join(__dirname, '..', 'media', 'icon-525.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      enableRemoteModule: false,
      nodeIntegration: false,
      sandbox: false,
      webSecurity: false
    }
  });

  // Force remove menu from this window
  mainWindow.removeMenu();
  mainWindow.setMenuBarVisibility(false);

  // Block default Electron/Chromium keyboard shortcuts
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (
      (input.control && input.key.toLowerCase() === 'r') ||
      (input.control && input.shift && input.key.toLowerCase() === 'i') ||
      input.key === 'F5' ||
      input.key === 'F11' ||
      input.key === 'F12'
    ) {
      event.preventDefault();
    }
  });

  mainWindow.loadFile(path.join(__dirname, '..', 'index.html'));

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.on('ready', createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  }
});

// IPC handler for folder selection dialog
ipcMain.handle('select-folder', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory'],
    title: 'Select Content Pack Folder',
    buttonLabel: 'Load Content Pack'
  });
  return result;
});

// IPC handler to check if a file exists
ipcMain.handle('file-exists', async (event, filePath) => {
  try {
    await fs.promises.access(filePath, fs.constants.F_OK);
    return true;
  } catch {
    return false;
  }
});

// IPC handler to read a file
ipcMain.handle('read-file', async (event, filePath) => {
  try {
    const content = await fs.promises.readFile(filePath, 'utf-8');
    return { success: true, content };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// IPC handler to list directory contents
ipcMain.handle('list-directory', async (event, dirPath) => {
  try {
    const entries = await fs.promises.readdir(dirPath, { withFileTypes: true });
    return {
      success: true,
      files: entries.map(e => ({
        name: e.name,
        isDirectory: e.isDirectory()
      }))
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// IPC handler to reload the window
ipcMain.handle('reload-window', () => {
  if (mainWindow) mainWindow.reload();
});

// IPC handler to toggle developer tools
ipcMain.handle('toggle-devtools', () => {
  if (mainWindow) mainWindow.webContents.toggleDevTools();
});

import { app, BrowserWindow } from 'electron';
import path from 'path';
import { fileURLToPath } from 'url';
import { fork } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let serverProcess = null;

function startBackend() {
  const userDataPath = app.getPath('userData');
  // Use app.getAppPath() to ensure it finds the correct path in production asar
  const serverPath = app.isPackaged 
    ? path.join(process.resourcesPath, 'app.asar', 'server', 'server.js')
    : path.join(__dirname, '../server/server.js');

  console.log('Starting backend at:', serverPath);
  console.log('DB Path:', userDataPath);
  
  serverProcess = fork(serverPath, [], {
    env: {
      ...process.env,
      DB_PATH: userDataPath,
      PORT: '3000'
    }
  });

  serverProcess.on('error', (err) => {
    console.error('Failed to start backend process:', err);
  });
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 768,
    title: 'Vault.',
    autoHideMenuBar: true, // Hide menu bar for a clean look
    icon: path.join(__dirname, '../build/icon.png'),
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    },
    backgroundColor: '#0A0A0A', // Match React app background
  });

  // Load from Vite dev server if running in development mode
  if (process.env.NODE_ENV === 'development' || !app.isPackaged) {
    win.loadURL('http://localhost:5173');
    // win.webContents.openDevTools();
  } else {
    // Load the production build
    win.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

app.setAppUserModelId('com.vault.finance');

app.whenReady().then(() => {
  startBackend();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('quit', () => {
  if (serverProcess) {
    serverProcess.kill();
  }
});

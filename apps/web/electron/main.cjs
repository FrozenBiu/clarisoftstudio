const { app, BrowserWindow, ipcMain, dialog, Menu } = require('electron');
const path = require('path');
const fs = require('fs');
const { exec } = require('child_process');

// Disable default Electron menu bar (File, Edit, View, Window)
Menu.setApplicationMenu(null);

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 720,
    title: 'ClaritySoft Studio - Videojet / CLARiTY Message Designer',
    backgroundColor: '#f1f5f9',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  mainWindow.removeMenu();

  const isDev = process.env.NODE_ENV === 'development';
  const distHtml = path.join(__dirname, '../dist/index.html');

  if (isDev) {
    const devServerUrl = process.env.VITE_DEV_SERVER_URL || 'http://localhost:5173';
    mainWindow.loadURL(devServerUrl);
  } else if (fs.existsSync(distHtml)) {
    mainWindow.loadFile(distHtml);
  } else {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL || 'http://localhost:5173');
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// IPC Handlers
ipcMain.handle('dialog:saveCiff', async (event, { defaultName, content }) => {
  const result = await dialog.showSaveDialog(mainWindow, {
    title: 'Lưu bản tin CIFF',
    defaultPath: defaultName || 'TEMPLATE.ciff',
    filters: [
      { name: 'Videojet CIFF Files (*.ciff)', extensions: ['ciff'] },
      { name: 'XML Files (*.xml)', extensions: ['xml'] },
      { name: 'All Files (*.*)', extensions: ['*'] }
    ]
  });

  if (!result.canceled && result.filePath) {
    fs.writeFileSync(result.filePath, content, 'utf8');
    return { success: true, filePath: result.filePath };
  }
  return { success: false, canceled: true };
});

ipcMain.handle('dialog:openCiff', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Mở bản tin Videojet CIFF',
    filters: [
      { name: 'Videojet CIFF Files (*.ciff, *.xml)', extensions: ['ciff', 'xml'] },
      { name: 'All Files (*.*)', extensions: ['*'] }
    ],
    properties: ['openFile']
  });

  if (!result.canceled && result.filePaths.length > 0) {
    const filePath = result.filePaths[0];
    const content = fs.readFileSync(filePath, 'utf8');
    return { success: true, filePath, content, fileName: path.basename(filePath) };
  }
  return { success: false, canceled: true };
});

// Detect USB Removable Drives (Windows)
ipcMain.handle('usb:detectDrives', async () => {
  return new Promise((resolve) => {
    // DriveType 2 = Removable Drive in Win32
    const cmd = 'powershell -NoProfile -Command "Get-CimInstance Win32_LogicalDisk | Where-Object { $_.DriveType -eq 2 } | Select-Object DeviceID, VolumeName, Size, FreeSpace | ConvertTo-Json"';
    exec(cmd, (err, stdout) => {
      if (err || !stdout.trim()) {
        resolve([]);
        return;
      }
      try {
        const parsed = JSON.parse(stdout);
        const list = Array.isArray(parsed) ? parsed : [parsed];
        const drives = list.map(d => ({
          letter: d.DeviceID,
          name: d.VolumeName || 'USB Drive',
          sizeBytes: d.Size,
          freeBytes: d.FreeSpace
        }));
        resolve(drives);
      } catch {
        resolve([]);
      }
    });
  });
});

// Direct export to USB Drive
ipcMain.handle('usb:writeDirectly', async (event, { driveLetter, jobCode, ciffContent }) => {
  try {
    const filename = `${jobCode || 'TEMPLATE'}.ciff`;
    const rootPath = path.join(driveLetter, filename);
    const jobsDir = path.join(driveLetter, 'JOBS');
    const jobsPath = path.join(jobsDir, filename);

    // 1. Ghi tại thư mục gốc
    fs.writeFileSync(rootPath, ciffContent, 'utf8');

    // 2. Ghi tại thư mục /JOBS/
    if (!fs.existsSync(jobsDir)) {
      fs.mkdirSync(jobsDir, { recursive: true });
    }
    fs.writeFileSync(jobsPath, ciffContent, 'utf8');

    return { success: true, rootPath, jobsPath };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

app.whenReady().then(() => {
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

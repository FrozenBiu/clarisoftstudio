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

// Helper đọc nội dung file hỗ trợ tự động giải mã UTF-16LE có BOM/không BOM và UTF-8
function readCiffFile(filePath) {
  const buf = fs.readFileSync(filePath);
  let content = '';
  if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xfe) {
    content = buf.toString('utf16le');
  } else if (buf.length >= 2 && buf[0] === 0xfe && buf[1] === 0xff) {
    content = buf.swap16().toString('utf16le');
  } else if (buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) {
    content = buf.subarray(3).toString('utf8');
  } else {
    let nullCount = 0;
    const checkLen = Math.min(buf.length, 200);
    for (let i = 1; i < checkLen; i += 2) {
      if (buf[i] === 0) nullCount++;
    }
    content = nullCount > checkLen / 4 ? buf.toString('utf16le') : buf.toString('utf8');
  }
  if (content.charCodeAt(0) === 0xfeff) {
    content = content.slice(1);
  }
  return content;
}

// Helper ghi file CIFF chuẩn UTF-16LE có BOM theo đặc tả Videojet / CLARiSOFT
function getCiffBuffer(content) {
  if (content.includes('encoding="UTF-16"') || content.includes('encoding="utf-16"')) {
    const bom = Buffer.from([0xff, 0xfe]);
    const body = Buffer.from(content, 'utf16le');
    return Buffer.concat([bom, body]);
  }
  return Buffer.from(content, 'utf8');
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
    fs.writeFileSync(result.filePath, getCiffBuffer(content));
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
    const content = readCiffFile(filePath);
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

    const buffer = getCiffBuffer(ciffContent);

    // 1. Ghi tại thư mục gốc
    fs.writeFileSync(rootPath, buffer);

    // 2. Ghi tại thư mục /JOBS/
    if (!fs.existsSync(jobsDir)) {
      fs.mkdirSync(jobsDir, { recursive: true });
    }
    fs.writeFileSync(jobsPath, buffer);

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

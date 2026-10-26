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
    title: 'CLARiSOFT',
    backgroundColor: '#f1f5f9',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  mainWindow.removeMenu();

  const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;
  const distHtml = path.join(__dirname, '../dist/index.html');
  const devServerUrl = process.env.VITE_DEV_SERVER_URL || 'http://localhost:5173';

  if (isDev) {
    // Development mode: Kết nối trực tiếp vào Vite Dev Server để nhận Hot Reload (HMR) tức thì khi sửa code
    mainWindow.loadURL(devServerUrl).catch((err) => {
      console.warn('Không thể kết nối Vite Dev Server, fallback về distHtml:', err.message);
      if (fs.existsSync(distHtml)) {
        mainWindow.loadFile(distHtml);
      }
    });

    // Cho phép phím tắt F5 hoặc Ctrl+R để tải lại trang, F12 hoặc Ctrl+Shift+I để mở DevTools khi phát triển
    mainWindow.webContents.on('before-input-event', (event, input) => {
      if ((input.control && input.key.toLowerCase() === 'r') || input.key === 'F5') {
        mainWindow.reload();
      }
      if ((input.control && input.shift && input.key.toLowerCase() === 'i') || input.key === 'F12') {
        mainWindow.webContents.toggleDevTools();
      }
    });
  } else if (fs.existsSync(distHtml)) {
    mainWindow.loadFile(distHtml);
  } else {
    mainWindow.loadURL(devServerUrl);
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

// Quản lý cấu hình người dùng & lưu vết thư mục mở lần cuối
function getSettingsFilePath() {
  try {
    return path.join(app.getPath('userData'), 'user-settings.json');
  } catch (e) {
    return path.join(__dirname, 'user-settings.json');
  }
}

function loadUserSettings() {
  try {
    const file = getSettingsFilePath();
    if (fs.existsSync(file)) {
      return JSON.parse(fs.readFileSync(file, 'utf8'));
    }
  } catch (e) {
    console.warn('Lỗi đọc user-settings.json:', e);
  }
  return {};
}

function saveUserSettings(settings) {
  try {
    const file = getSettingsFilePath();
    const current = loadUserSettings();
    const updated = { ...current, ...settings };
    fs.writeFileSync(file, JSON.stringify(updated, null, 2), 'utf8');
  } catch (e) {
    console.warn('Lỗi ghi user-settings.json:', e);
  }
}

// IPC Handlers
ipcMain.handle('app:setTitle', async (event, title) => {
  if (mainWindow && typeof title === 'string') {
    mainWindow.setTitle(title);
    return true;
  }
  return false;
});

ipcMain.handle('dialog:saveCiff', async (event, { defaultName, content, filePath, saveAs }) => {
  if (filePath && !saveAs) {
    try {
      fs.writeFileSync(filePath, getCiffBuffer(content));
      const lastDir = path.dirname(filePath);
      saveUserSettings({ lastDirectory: lastDir });
      return { success: true, filePath };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }

  const settings = loadUserSettings();
  let defaultSavePath = filePath || defaultName || 'TEMPLATE.ciff';
  if (!filePath && settings.lastDirectory && fs.existsSync(settings.lastDirectory)) {
    defaultSavePath = path.join(settings.lastDirectory, defaultName || 'TEMPLATE.ciff');
  }

  const result = await dialog.showSaveDialog(mainWindow, {
    title: 'Lưu bản tin CIFF',
    defaultPath: defaultSavePath,
    filters: [
      { name: 'Videojet CIFF Files (*.ciff)', extensions: ['ciff'] },
      { name: 'XML Files (*.xml)', extensions: ['xml'] },
      { name: 'All Files (*.*)', extensions: ['*'] }
    ]
  });

  if (!result.canceled && result.filePath) {
    fs.writeFileSync(result.filePath, getCiffBuffer(content));
    const lastDir = path.dirname(result.filePath);
    saveUserSettings({ lastDirectory: lastDir });
    return { success: true, filePath: result.filePath };
  }
  return { success: false, canceled: true };
});

ipcMain.handle('dialog:openCiff', async (event, options) => {
  const settings = loadUserSettings();
  let defaultPath = options && options.defaultPath;
  if (!defaultPath && settings.lastDirectory && fs.existsSync(settings.lastDirectory)) {
    defaultPath = settings.lastDirectory;
  }

  const dialogOptions = {
    title: 'Mở bản tin Videojet CIFF',
    filters: [
      { name: 'Videojet CIFF Files (*.ciff, *.xml)', extensions: ['ciff', 'xml'] },
      { name: 'All Files (*.*)', extensions: ['*'] }
    ],
    properties: ['openFile']
  };

  if (defaultPath) {
    dialogOptions.defaultPath = defaultPath;
  }

  const result = await dialog.showOpenDialog(mainWindow, dialogOptions);

  if (!result.canceled && result.filePaths.length > 0) {
    const filePath = result.filePaths[0];
    const lastDir = path.dirname(filePath);
    saveUserSettings({ lastDirectory: lastDir });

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

// Cache for system fonts
let cachedSystemFonts = null;

function getFallbackFonts() {
  return [
    'Arial',
    'Calibri',
    'Cambria',
    'Candara',
    'Comic Sans MS',
    'Consolas',
    'Courier New',
    'Franklin Gothic Medium',
    'Georgia',
    'Impact',
    'Lucida Console',
    'Microsoft Sans Serif',
    'Palatino Linotype',
    'Segoe UI',
    'Swiss 721',
    'Tahoma',
    'Times New Roman',
    'Trebuchet MS',
    'Verdana'
  ];
}

// Get all installed fonts on the operating system
ipcMain.handle('system:getFonts', async () => {
  if (cachedSystemFonts && cachedSystemFonts.length > 0) {
    return cachedSystemFonts;
  }

  return new Promise((resolve) => {
    if (process.platform === 'win32') {
      const cmd = 'powershell -NoProfile -Command "Add-Type -AssemblyName System.Drawing; [System.Drawing.FontFamily]::Families.Name"';
      exec(cmd, { maxBuffer: 10 * 1024 * 1024 }, (err, stdout) => {
        if (!err && stdout && stdout.trim()) {
          const list = stdout
            .split(/\r?\n/)
            .map(s => s.trim())
            .filter(Boolean);
          if (list.length > 0) {
            cachedSystemFonts = Array.from(new Set(list));
            resolve(cachedSystemFonts);
            return;
          }
        }
        resolve(getFallbackFonts());
      });
    } else {
      resolve(getFallbackFonts());
    }
  });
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

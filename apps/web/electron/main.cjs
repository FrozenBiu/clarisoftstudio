const { app, BrowserWindow, ipcMain, dialog, Menu } = require('electron');
const path = require('path');
const fs = require('fs');
const net = require('net');
const { exec, execSync } = require('child_process');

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

// Helper lấy danh sách file font TrueType (.ttf) theo biến thể sử dụng trong bản tin
// Khớp 100% với CLARiSOFT:
// Cache cho bảng ánh xạ font Windows Registry (Tên hiển thị -> Tên file .ttf / .otf / .ttc)
let cachedFontRegistry = null;
let cachedFontNames = null;

function getSystemFontRegistry() {
  if (cachedFontRegistry) return cachedFontRegistry;
  const result = new Map();
  const displayNames = new Set();

  if (process.platform === 'win32') {
    const hives = ['HKLM', 'HKCU'];
    for (const hive of hives) {
      try {
        const out = execSync(`reg query "${hive}\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Fonts"`, { encoding: 'utf8' });
        for (const line of out.split(/\r?\n/)) {
          const parts = line.split(/\s+REG_SZ\s+/);
          if (parts.length === 2) {
            const rawName = parts[0].trim();
            const fileName = parts[1].trim();
            const cleanName = rawName.replace(/\s*\([^)]*\)\s*$/, '').trim();
            if (cleanName) {
              displayNames.add(cleanName);
              result.set(cleanName.toLowerCase(), fileName);
              result.set(rawName.toLowerCase(), fileName);
            }
          }
        }
      } catch {}
    }
  }
  cachedFontRegistry = result;
  cachedFontNames = Array.from(displayNames).sort((a, b) => a.localeCompare(b));
  return result;
}

function resolveFontFilePath(fileName) {
  if (path.isAbsolute(fileName) && fs.existsSync(fileName)) {
    return fileName;
  }
  const winFontsDir = path.join(process.env.WINDIR || 'C:\\Windows', 'Fonts');
  const p1 = path.join(winFontsDir, fileName);
  if (fs.existsSync(p1)) return p1;

  const userFontsDir = path.join(process.env.LOCALAPPDATA || '', 'Microsoft', 'Windows', 'Fonts');
  const p2 = path.join(userFontsDir, fileName);
  if (fs.existsSync(p2)) return p2;

  return null;
}

// Helper lấy danh sách file font TrueType/OpenType (.ttf, .otf) theo biến thể sử dụng trong bản tin
// Khớp 100% với CLARiSOFT:
// - Luôn xuất file Regular (vd: arial.ttf, NotoSans-Regular.ttf, NotoSans-Italic.ttf)
// - Nếu bản tin có dùng trường Bold: xuất thêm file bold (vd: arialbd.ttf, NotoSans-Bold.ttf)
// - Nếu bản tin có dùng trường Italic: xuất thêm file italic (vd: ariali.ttf, NotoSans-Italic.ttf)
// - Nếu bản tin có dùng trường Bold + Italic: xuất thêm file bold italic (vd: arialbi.ttf)
function getFontVariantFiles(fontFamily, { hasRegular = true, hasBold = false, hasItalic = false, hasBoldItalic = false } = {}) {
  const cleanFamily = (fontFamily || '').toLowerCase().trim();
  if (!cleanFamily) return [];

  const results = [];
  const addedFiles = new Set();

  function addResult(fn) {
    if (!fn) return;
    const resolvedPath = resolveFontFilePath(fn);
    if (resolvedPath && !addedFiles.has(path.basename(resolvedPath).toLowerCase())) {
      addedFiles.add(path.basename(resolvedPath).toLowerCase());
      results.push({
        fileName: path.basename(resolvedPath),
        fullPath: resolvedPath
      });
    }
  }

  // 1. Quét từ Windows Registry (Độ chính xác cao nhất cho mọi font hệ thống: Arial, Noto Sans, Segoe, ...)
  const reg = getSystemFontRegistry();

  // Kiểm tra nếu tên font khớp trực tiếp 100% trong registry (vd: "Noto Sans Italic" -> "NotoSans-Italic.ttf")
  const directMatch = reg.get(cleanFamily);
  if (directMatch) {
    addResult(directMatch);
  }

  let regularFile = null;
  let boldFile = null;
  let italicFile = null;
  let boldItalicFile = null;

  for (const [fontName, fileName] of reg.entries()) {
    // Loại bỏ hậu tố định dạng font như (TrueType), (OpenType)
    const baseName = fontName.replace(/\s*\([^)]*\)\s*$/, '').trim();
    if (!baseName.startsWith(cleanFamily)) continue;

    const suffix = baseName.slice(cleanFamily.length).trim();
    if (!suffix || suffix === 'regular') {
      if (!regularFile) regularFile = fileName;
    } else if (suffix === 'bold') {
      if (!boldFile) boldFile = fileName;
    } else if (suffix === 'italic') {
      if (!italicFile) italicFile = fileName;
    } else if (suffix === 'bold italic' || suffix === 'italic bold') {
      if (!boldItalicFile) boldItalicFile = fileName;
    }
  }

  // Luôn xuất file Regular nếu chưa có
  if (regularFile) addResult(regularFile);
  // Nếu có trường Bold
  if (hasBold && boldFile) addResult(boldFile);
  // Nếu có trường Italic
  if (hasItalic && italicFile) addResult(italicFile);
  // Nếu có trường Bold Italic
  if (hasBoldItalic && boldItalicFile) addResult(boldItalicFile);

  if (results.length > 0) return results;

  // 2. Fallback: Quét theo tên file trong C:\Windows\Fonts và User Fonts
  const fontDirs = [
    path.join(process.env.WINDIR || 'C:\\Windows', 'Fonts'),
    path.join(process.env.LOCALAPPDATA || '', 'Microsoft', 'Windows', 'Fonts')
  ];

  const targetPrefix = cleanFamily.replace(/[^a-z0-9]/g, '');
  for (const dir of fontDirs) {
    if (!fs.existsSync(dir)) continue;
    try {
      const allFiles = fs.readdirSync(dir);
      for (const f of allFiles) {
        const lower = f.toLowerCase();
        if (lower.endsWith('.ttf') || lower.endsWith('.otf') || lower.endsWith('.ttc')) {
          const cleanF = lower.replace(/[^a-z0-9]/g, '');
          if (cleanF.includes(targetPrefix)) {
            addResult(f);
          }
        }
      }
    } catch {}
  }

  // 3. Fallback: Kiểm tra font nội bộ app
  try {
    const appAssetsDir = path.join(__dirname, '../dist/assets');
    if (fs.existsSync(appAssetsDir)) {
      const assetFiles = fs.readdirSync(appAssetsDir);
      const cleanPrefix = cleanFamily.replace(/[^a-z0-9]/g, '');
      const foundAsset = assetFiles.find(f => (f.toLowerCase().endsWith('.ttf') || f.toLowerCase().endsWith('.otf')) && f.toLowerCase().includes(cleanPrefix));
      if (foundAsset) {
        results.push({ fileName: `${cleanFamily.toUpperCase()}.ttf`, fullPath: path.join(appAssetsDir, foundAsset) });
      }
    }
  } catch {}

  return results;
}

// Detect USB Removable Drives (Windows)
ipcMain.handle('usb:detectDrives', async () => {
  return new Promise((resolve) => {
    // DriveType 2 = Removable Drive trong Win32
    const cmd = 'powershell -NoProfile -Command "Get-CimInstance Win32_LogicalDisk | Where-Object DriveType -eq 2 | Select-Object DeviceID, VolumeName, Size, FreeSpace | ConvertTo-Json"';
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
          sizeBytes: d.Size || 0,
          freeBytes: d.FreeSpace || 0
        }));
        resolve(drives);
      } catch {
        resolve([]);
      }
    });
  });
});

// Xuất trọn bộ gói bản tin chuẩn Videojet CLARiSOFT ra USB
// Cấu trúc chuẩn: Jobs/<job>.ciff, Fonts/<font>.ttf (CHỈ các font được dùng theo biến thể), Graphics/<pic>.bmp
ipcMain.handle('usb:exportFullPackage', async (event, { driveLetter, jobCode, ciffContent, usedFonts = [], usedGraphics = [] }) => {
  try {
    const filename = `${jobCode || 'TEMPLATE'}.ciff`;
    const exportedFiles = [];

    // 1. Thư mục Jobs/
    const jobsDir = path.join(driveLetter, 'Jobs');
    if (!fs.existsSync(jobsDir)) {
      fs.mkdirSync(jobsDir, { recursive: true });
    }
    const jobFilePath = path.join(jobsDir, filename);
    const ciffBuffer = getCiffBuffer(ciffContent);
    fs.writeFileSync(jobFilePath, ciffBuffer);
    exportedFiles.push({
      path: jobFilePath,
      sizeBytes: ciffBuffer.length,
      category: 'Job'
    });

    // 2. Thư mục Fonts/ (CHỈ copy các file font mà bản tin thực sự dùng theo biến thể)
    const fontsDir = path.join(driveLetter, 'Fonts');
    if (!fs.existsSync(fontsDir)) {
      fs.mkdirSync(fontsDir, { recursive: true });
    }

    const copiedFontFiles = new Set();
    for (const fontItem of usedFonts) {
      const fontName = typeof fontItem === 'string' ? fontItem : fontItem.family;
      const usageOpts = typeof fontItem === 'object'
        ? {
            hasRegular: fontItem.hasRegular !== false,
            hasBold: !!fontItem.hasBold,
            hasItalic: !!fontItem.hasItalic,
            hasBoldItalic: !!fontItem.hasBoldItalic
          }
        : { hasRegular: true, hasBold: false, hasItalic: false, hasBoldItalic: false };

      const fontFiles = getFontVariantFiles(fontName, usageOpts);
      for (const fontInfo of fontFiles) {
        if (fontInfo && !copiedFontFiles.has(fontInfo.fileName.toLowerCase())) {
          copiedFontFiles.add(fontInfo.fileName.toLowerCase());
          const destFontPath = path.join(fontsDir, fontInfo.fileName);
          fs.copyFileSync(fontInfo.fullPath, destFontPath);
          const stat = fs.statSync(destFontPath);
          exportedFiles.push({
            path: destFontPath,
            sizeBytes: stat.size,
            category: 'Font'
          });
        }
      }
    }

    // 3. Thư mục Graphics/
    const graphicsDir = path.join(driveLetter, 'Graphics');
    if (!fs.existsSync(graphicsDir)) {
      fs.mkdirSync(graphicsDir, { recursive: true });
    }

    for (const g of usedGraphics) {
      if (g.bitmapBase64) {
        const cleanBase64 = g.bitmapBase64.replace(/^data:image\/[a-z]+;base64,/, '');
        const bmpBuf = Buffer.from(cleanBase64, 'base64');
        const bmpName = `${g.name || 'Graphic'}.bmp`;
        const destBmpPath = path.join(graphicsDir, bmpName);
        fs.writeFileSync(destBmpPath, bmpBuf);
        exportedFiles.push({
          path: destBmpPath,
          sizeBytes: bmpBuf.length,
          category: 'Graphic'
        });
      }
    }

    return { success: true, files: exportedFiles };
  } catch (err) {
    console.error('Lỗi exportFullPackage USB:', err);
    return { success: false, error: err.message };
  }
});

// Truyền bản tin và điều khiển máy in qua TCP/IP theo chuẩn Zipher Text Communications Protocol
ipcMain.handle('printer:sendTcpJob', async (event, { ip, port = 3001, jobCode, ciffContent, selectAfterDownload }) => {
  return new Promise((resolve) => {
    if (!ip) {
      resolve({ success: false, error: 'Chưa cấu hình địa chỉ IP máy in' });
      return;
    }

    const client = new net.Socket();
    let isResolved = false;
    let responseData = '';

    const cleanup = () => {
      if (!client.destroyed) client.destroy();
    };

    client.setTimeout(6000);

    client.connect(port, ip, () => {
      // 1. Gửi ký tự Carriage Return (\r) để reset parser buffer của CLARiTY
      client.write('\r');

      // 2. Gửi lệnh chọn bản tin SEL|<jobCode>|\r nếu chọn Download and Select
      if (selectAfterDownload) {
        const selCmd = `SEL|${jobCode || 'TEMPLATE'}|\r`;
        client.write(selCmd);
      } else {
        // Gửi lệnh truy vấn trạng thái GST\r
        client.write('GST\r');
      }
    });

    client.on('data', (data) => {
      responseData += data.toString('utf8');
      if (responseData.includes('ACK') || responseData.includes('STS') || responseData.includes('ERR')) {
        if (!isResolved) {
          isResolved = true;
          cleanup();
          const isSuccess = !responseData.includes('ERR');
          resolve({
            success: isSuccess,
            message: isSuccess
              ? `Đã gửi lệnh thành công tới máy in ${ip}:${port} (${selectAfterDownload ? 'Download & Select' : 'Download'})`
              : `Máy in phản hồi lỗi: ${responseData.trim()}`,
            response: responseData.trim()
          });
        }
      }
    });

    client.on('timeout', () => {
      if (!isResolved) {
        isResolved = true;
        cleanup();
        resolve({ success: false, error: `Hết thời gian chờ (Timeout 6s) khi kết nối tới máy in ${ip}:${port}` });
      }
    });

    client.on('error', (err) => {
      if (!isResolved) {
        isResolved = true;
        cleanup();
        resolve({ success: false, error: `Không thể kết nối tới máy in tại ${ip}:${port} (${err.message})` });
      }
    });
  });
});

// Direct export to USB Drive (Legacy single file)
ipcMain.handle('usb:writeDirectly', async (event, { driveLetter, jobCode, ciffContent }) => {
  try {
    const filename = `${jobCode || 'TEMPLATE'}.ciff`;
    const rootPath = path.join(driveLetter, filename);
    const jobsDir = path.join(driveLetter, 'JOBS');
    const jobsPath = path.join(jobsDir, filename);

    const buffer = getCiffBuffer(ciffContent);
    fs.writeFileSync(rootPath, buffer);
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

// Get all installed fonts on the operating system (chuẩn theo Windows Font Registry như CLARiSOFT gốc)
ipcMain.handle('system:getFonts', async () => {
  if (cachedSystemFonts && cachedSystemFonts.length > 0) {
    return cachedSystemFonts;
  }

  try {
    getSystemFontRegistry();
    if (cachedFontNames && cachedFontNames.length > 0) {
      cachedSystemFonts = cachedFontNames;
      return cachedSystemFonts;
    }
  } catch (err) {
    console.warn('Lỗi đọc font từ Windows Registry:', err);
  }

  return getFallbackFonts();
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

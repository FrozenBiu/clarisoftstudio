export interface UsbDriveInfo {
  letter: string;
  name: string;
  sizeBytes: number;
  freeBytes: number;
}

export interface ExportedUsbFile {
  path: string;
  sizeBytes: number;
  category: 'Job' | 'Font' | 'Graphic';
}

export interface FontUsageInfo {
  family: string;
  hasRegular?: boolean;
  hasBold?: boolean;
  hasItalic?: boolean;
  hasBoldItalic?: boolean;
}

export interface ExportUsbPackageOptions {
  driveLetter: string;
  jobCode: string;
  ciffContent: string;
  usedFonts: Array<string | FontUsageInfo>;
  usedGraphics: Array<{ name: string; bitmapBase64?: string }>;
}

export interface SendTcpJobOptions {
  ip: string;
  port: number;
  jobCode: string;
  ciffContent: string;
  selectAfterDownload: boolean;
}

export interface ElectronAPI {
  isElectron: boolean;
  saveCiff: (options: { defaultName?: string; content: string; filePath?: string; saveAs?: boolean }) => Promise<{ success: boolean; filePath?: string; canceled?: boolean; error?: string }>;
  openCiff: (options?: { defaultPath?: string }) => Promise<{ success: boolean; filePath?: string; content?: string; fileName?: string; canceled?: boolean }>;
  detectUsbDrives: () => Promise<UsbDriveInfo[]>;
  writeToUsb: (options: { driveLetter: string; jobCode: string; ciffContent: string }) => Promise<{ success: boolean; rootPath?: string; jobsPath?: string; error?: string }>;
  exportUsbPackage: (options: ExportUsbPackageOptions) => Promise<{ success: boolean; files?: ExportedUsbFile[]; error?: string }>;
  sendTcpJob: (options: SendTcpJobOptions) => Promise<{ success: boolean; message?: string; response?: string; error?: string }>;
  getSystemFonts?: () => Promise<string[]>;
  setTitle?: (title: string) => Promise<boolean>;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}

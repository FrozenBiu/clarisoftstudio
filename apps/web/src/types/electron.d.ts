export interface UsbDriveInfo {
  letter: string;
  name: string;
  sizeBytes: number;
  freeBytes: number;
}

export interface ElectronAPI {
  isElectron: boolean;
  saveCiff: (options: { defaultName?: string; content: string; filePath?: string; saveAs?: boolean }) => Promise<{ success: boolean; filePath?: string; canceled?: boolean; error?: string }>;
  openCiff: (options?: { defaultPath?: string }) => Promise<{ success: boolean; filePath?: string; content?: string; fileName?: string; canceled?: boolean }>;
  detectUsbDrives: () => Promise<UsbDriveInfo[]>;
  writeToUsb: (options: { driveLetter: string; jobCode: string; ciffContent: string }) => Promise<{ success: boolean; rootPath?: string; jobsPath?: string; error?: string }>;
  getSystemFonts?: () => Promise<string[]>;
  setTitle?: (title: string) => Promise<boolean>;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  saveCiff: (options) => ipcRenderer.invoke('dialog:saveCiff', options),
  openCiff: (options) => ipcRenderer.invoke('dialog:openCiff', options),
  detectUsbDrives: () => ipcRenderer.invoke('usb:detectDrives'),
  writeToUsb: (options) => ipcRenderer.invoke('usb:writeDirectly', options),
  getSystemFonts: () => ipcRenderer.invoke('system:getFonts'),
  setTitle: (title) => ipcRenderer.invoke('app:setTitle', title)
});

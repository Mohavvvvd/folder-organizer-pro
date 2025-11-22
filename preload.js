const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  selectFolder: () => ipcRenderer.invoke('select-folder'),
  getSystemFolders: () => ipcRenderer.invoke('get-system-folders'),
  scanFolder: (folderPath) => ipcRenderer.invoke('scan-folder', folderPath),
  organizeFiles: (folderPath) => ipcRenderer.invoke('organize-files', folderPath),
  showDialog: (options) => ipcRenderer.invoke('show-dialog', options),
  openExternal: (url) => ipcRenderer.invoke('open-external', url),
  
  // Progress listeners
  onScanProgress: (callback) => ipcRenderer.on('scan-progress-update', callback),
  removeScanProgress: (callback) => ipcRenderer.removeListener('scan-progress-update', callback)
});
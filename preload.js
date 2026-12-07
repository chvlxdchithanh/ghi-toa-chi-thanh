// Cầu nối an toàn giữa giao diện (app/index.html) và máy tính
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('native', {
  fetch: (opts) => ipcRenderer.invoke('ai:fetch', opts),
  transcribe: (opts) => ipcRenderer.invoke('ai:transcribe', opts),
  askMic: () => ipcRenderer.invoke('mic:ask'),
  backup: (json) => ipcRenderer.invoke('backup:write', json),
  openBackupFolder: () => ipcRenderer.invoke('backup:open'),
  version: () => ipcRenderer.invoke('app:version'),
  refocus: () => ipcRenderer.send('win:refocus'),
});

// Cầu nối an toàn giữa giao diện (app/index.html) và máy tính
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('native', {
  fetch: (opts) => ipcRenderer.invoke('ai:fetch', opts),
  transcribe: (opts) => ipcRenderer.invoke('ai:transcribe', opts),
  askMic: () => ipcRenderer.invoke('mic:ask'),
  backup: (json, tag) => ipcRenderer.invoke('backup:write', json, tag),
  openBackupFolder: () => ipcRenderer.invoke('backup:open'),
  backupInfo: () => ipcRenderer.invoke('backup:info'),
  backupChoose: () => ipcRenderer.invoke('backup:choose'),
  backupReset: () => ipcRenderer.invoke('backup:reset'),
  version: () => ipcRenderer.invoke('app:version'),
  refocus: () => ipcRenderer.send('win:refocus'),
  print: (opts) => ipcRenderer.invoke('win:print', opts),   // in đúng khổ giấy A4 / A5
  googleLogin: (opts) => ipcRenderer.invoke('google:login', opts),   // đăng nhập / liên kết Google qua trình duyệt
  googleCancel: () => ipcRenderer.invoke('google:cancel'),
  // tự cập nhật (Windows + macOS)
  updCheck: () => ipcRenderer.invoke('upd:check'),
  updInstall: () => ipcRenderer.send('upd:install'),
  onUpd: (cb) => ipcRenderer.on('upd:state', (_e, s) => cb(s)),
  platform: process.platform,
});

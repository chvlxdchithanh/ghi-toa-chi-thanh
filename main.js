// Ứng dụng máy tính (Electron) bọc quanh app/index.html
const { app, BrowserWindow, ipcMain, shell, Menu, session, systemPreferences } = require('electron');
const path = require('path');
const fs = require('fs');

// Chỉ cho phép gọi tới máy chủ của 3 nhà cung cấp AI
const AI_HOSTS = ['generativelanguage.googleapis.com', 'api.groq.com', 'api.openai.com'];
const KEEP_BACKUPS = 60;

const backupDir = () => path.join(app.getPath('documents'), 'Ghi toa Chi Thanh', 'Sao luu');
const localDate = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

let win;
function createWindow() {
  win = new BrowserWindow({
    width: 1300,
    height: 860,
    minWidth: 900,
    minHeight: 600,
    title: 'Ghi Toa - VLXD Chí Thành',
    backgroundColor: '#f3f5f8',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false,
    },
  });
  win.loadFile(path.join(__dirname, 'app', 'index.html'));

  // Liên kết ngoài (lấy API key, trang tải bản mới…) mở bằng trình duyệt mặc định
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file:')) {
      e.preventDefault();
      if (/^https?:\/\//.test(url)) shell.openExternal(url);
    }
  });
}

function buildMenu() {
  const isMac = process.platform === 'darwin';
  const template = [
    ...(isMac ? [{ role: 'appMenu' }] : []),
    {
      label: 'Sửa',
      submenu: [
        { role: 'undo', label: 'Hoàn tác' }, { role: 'redo', label: 'Làm lại' }, { type: 'separator' },
        { role: 'cut', label: 'Cắt' }, { role: 'copy', label: 'Sao chép' }, { role: 'paste', label: 'Dán' },
        { role: 'selectAll', label: 'Chọn tất cả' },
      ],
    },
    {
      label: 'Xem',
      submenu: [
        { role: 'reload', label: 'Tải lại' }, { type: 'separator' },
        { role: 'zoomIn', label: 'Phóng to' }, { role: 'zoomOut', label: 'Thu nhỏ' }, { role: 'resetZoom', label: 'Cỡ chữ mặc định' },
        { type: 'separator' }, { role: 'togglefullscreen', label: 'Toàn màn hình' },
      ],
    },
    {
      label: 'Trợ giúp',
      submenu: [
        { label: 'Mở thư mục sao lưu', click: () => { fs.mkdirSync(backupDir(), { recursive: true }); shell.openPath(backupDir()); } },
        { label: 'Tải bản mới nhất', click: () => shell.openExternal('https://github.com/chvlxdchithanh/ghi-toa-chi-thanh/releases/latest') },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

// Gọi API AI từ tiến trình chính (tránh lỗi CORS của trình duyệt)
ipcMain.handle('ai:fetch', async (_e, { url, method, headers, body }) => {
  const u = new URL(url);
  if (u.protocol !== 'https:' || !AI_HOSTS.includes(u.hostname)) throw new Error('Địa chỉ không được phép: ' + u.hostname);
  const r = await fetch(url, { method: method || 'GET', headers: headers || {}, body });
  return { ok: r.ok, status: r.status, text: await r.text() };
});

// Gửi file ghi âm (WAV) để chép thành chữ — Groq / OpenAI cần multipart/form-data
ipcMain.handle('ai:transcribe', async (_e, { url, key, model, b64 }) => {
  const u = new URL(url);
  if (u.protocol !== 'https:' || !AI_HOSTS.includes(u.hostname)) throw new Error('Địa chỉ không được phép: ' + u.hostname);
  const fd = new FormData();
  fd.append('file', new Blob([Buffer.from(b64, 'base64')], { type: 'audio/wav' }), 'giong-noi.wav');
  fd.append('model', model);
  fd.append('language', 'vi');
  const r = await fetch(url, { method: 'POST', headers: { Authorization: 'Bearer ' + key }, body: fd });
  return { ok: r.ok, status: r.status, text: await r.text() };
});

// Xin quyền micro (macOS hiện hộp thoại hệ thống lần đầu)
ipcMain.handle('mic:ask', async () => {
  if (process.platform === 'darwin') return systemPreferences.askForMediaAccess('microphone');
  return true;
});

// Tự sao lưu mỗi ngày một file vào Documents/Ghi toa Chi Thanh/Sao luu
ipcMain.handle('backup:write', async (_e, json) => {
  if (typeof json !== 'string' || json.length < 2) return null;
  const dir = backupDir();
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `saoluu-${localDate()}.json`), json, 'utf8');
  const files = fs.readdirSync(dir).filter(f => /^saoluu-\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort();
  files.slice(0, Math.max(0, files.length - KEEP_BACKUPS)).forEach(f => fs.unlinkSync(path.join(dir, f)));
  return dir;
});
ipcMain.handle('backup:open', () => { fs.mkdirSync(backupDir(), { recursive: true }); return shell.openPath(backupDir()); });
ipcMain.handle('app:version', () => app.getVersion());
// Lỗi của Electron trên Windows: sau hộp thoại confirm()/alert() các ô nhập không nhận bàn phím nữa.
// Trang gọi lệnh này ngay sau mỗi hộp thoại để trả lại bàn phím cho cửa sổ.
ipcMain.on('win:refocus', () => {
  if (!win || win.isDestroyed()) return;
  win.blur(); win.focus(); win.webContents.focus();
});

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    // Chỉ cho phép trang của ứng dụng dùng micro (ghi âm đơn hàng); từ chối mọi quyền khác
    const allow = (wc, perm, details) => perm === 'media' && (wc?.getURL() || details?.requestingUrl || '').startsWith('file:')
      && (!details?.mediaTypes || details.mediaTypes.every(t => t === 'audio'));
    session.defaultSession.setPermissionRequestHandler((wc, perm, cb, details) => cb(allow(wc, perm, details)));
    session.defaultSession.setPermissionCheckHandler((wc, perm, origin, details) => perm === 'media' && String(origin || details?.requestingUrl || '').startsWith('file:'));
    buildMenu();
    createWindow();
    app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
  });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
}

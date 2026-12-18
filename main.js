// Ứng dụng máy tính (Electron) bọc quanh app/index.html
const { app, BrowserWindow, ipcMain, shell, Menu, session, systemPreferences, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

// Chỉ cho phép gọi tới máy chủ của 3 nhà cung cấp AI
const AI_HOSTS = ['generativelanguage.googleapis.com', 'api.groq.com', 'api.openai.com'];
const KEEP_BACKUPS = 60;

// thư mục tự sao lưu: mặc định Documents/Ghi toa Chi Thanh/Sao luu, đổi được trong Cài đặt (lưu ở cau-hinh.json trong thư mục dữ liệu của app)
const defBackupDir = () => path.join(app.getPath('documents'), 'Ghi toa Chi Thanh', 'Sao luu');
const cfgFile = () => path.join(app.getPath('userData'), 'cau-hinh.json');
const readCfg = () => { try { return JSON.parse(fs.readFileSync(cfgFile(), 'utf8')) || {}; } catch (e) { return {}; } };
const writeCfg = c => { fs.mkdirSync(path.dirname(cfgFile()), { recursive: true }); fs.writeFileSync(cfgFile(), JSON.stringify(c, null, 2), 'utf8'); };
const backupDir = () => { const d = readCfg().backupDir; return typeof d === 'string' && path.isAbsolute(d) ? d : defBackupDir(); };
const canWrite = dir => { try { fs.mkdirSync(dir, { recursive: true }); const f = path.join(dir, '.thu-ghi-' + process.pid); fs.writeFileSync(f, '1'); fs.unlinkSync(f); return true; } catch (e) { return false; } };
const countBk = dir => { try { return fs.readdirSync(dir).filter(f => /^saoluu-.*\.json$/.test(f)).length; } catch (e) { return 0; } };
let bkFell = false;   // lần ghi gần nhất không ghi được vào thư mục đã chọn → đã ghi tạm vào thư mục mặc định
// thư mục cài app (Windows: chỗ có file .exe; macOS: gói .app) — mỗi lần cập nhật, trình cài có thể xóa sạch → không để file sao lưu trong đó
const appDir = () => process.platform === 'darwin' ? path.resolve(app.getPath('exe'), '..', '..', '..') : path.dirname(app.getPath('exe'));
const inAppDir = d => { if (!app.isPackaged) return false; const n = s => { s = path.resolve(s); return process.platform === 'win32' ? s.toLowerCase() : s; }; const a = n(appDir()), x = n(d); return x === a || x.startsWith(a + path.sep); };
const bkInfo = () => { const dir = backupDir(), def = defBackupDir(), inApp = inAppDir(dir); return { dir, def, custom: dir !== def, ok: !inApp && canWrite(dir), inApp, appDir: appDir(), fell: bkFell, n: countBk(dir) }; };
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

// lấy các header hạn mức (x-ratelimit-*, retry-after) để app hiện lượt còn lại
const pickRL = h => { const o = {}; h.forEach((v, k) => { if (/^x-ratelimit-|^retry-after$/i.test(k)) o[k.toLowerCase()] = v; }); return o; };
// Gọi API AI từ tiến trình chính (tránh lỗi CORS của trình duyệt)
ipcMain.handle('ai:fetch', async (_e, { url, method, headers, body }) => {
  const u = new URL(url);
  if (u.protocol !== 'https:' || !AI_HOSTS.includes(u.hostname)) throw new Error('Địa chỉ không được phép: ' + u.hostname);
  const r = await fetch(url, { method: method || 'GET', headers: headers || {}, body });
  return { ok: r.ok, status: r.status, rl: pickRL(r.headers), text: await r.text() };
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
  return { ok: r.ok, status: r.status, rl: pickRL(r.headers), text: await r.text() };
});

// Xin quyền micro (macOS hiện hộp thoại hệ thống lần đầu)
ipcMain.handle('mic:ask', async () => {
  if (process.platform === 'darwin') return systemPreferences.askForMediaAccess('microphone');
  return true;
});

// Tự sao lưu mỗi ngày một file vào Documents/Ghi toa Chi Thanh/Sao luu
ipcMain.handle('backup:write', async (_e, json, tag) => {
  if (typeof json !== 'string' || json.length < 2) return null;
  let dir = backupDir();
  // thư mục đã chọn không ghi được (rút USB, ổ mạng mất…) → ghi tạm vào thư mục mặc định để không mất bản sao lưu
  bkFell = false;
  if (dir !== defBackupDir() && (inAppDir(dir) || !canWrite(dir))) { dir = defBackupDir(); bkFell = true; }
  fs.mkdirSync(dir, { recursive: true });
  // tag (vd "truoc-khi-xoa"): file riêng kèm giờ, không bị ghi đè và không bị tự xóa
  const t = /^[a-z0-9-]{1,40}$/.test(tag || '') ? `-${tag}-${new Date().toTimeString().slice(0, 8).replace(/:/g, '')}` : '';
  fs.writeFileSync(path.join(dir, `saoluu-${localDate()}${t}.json`), json, 'utf8');
  const files = fs.readdirSync(dir).filter(f => /^saoluu-\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort();
  files.slice(0, Math.max(0, files.length - KEEP_BACKUPS)).forEach(f => fs.unlinkSync(path.join(dir, f)));
  return { dir, fell: bkFell };
});
ipcMain.handle('backup:info', () => bkInfo());
// chọn thư mục sao lưu mới: chép các file sao lưu cũ sang (không xóa bản cũ, không ghi đè file trùng tên)
ipcMain.handle('backup:choose', async () => {
  const old = backupDir();
  const r = await dialog.showOpenDialog(win, { title: 'Chọn thư mục để lưu file sao lưu', defaultPath: old, buttonLabel: 'Chọn thư mục này', properties: ['openDirectory', 'createDirectory', 'promptToCreate'] });
  if (r.canceled || !r.filePaths || !r.filePaths[0]) return { cancel: true };
  let nd = path.resolve(r.filePaths[0]);
  if (path.parse(nd).root === nd) nd = path.join(nd, 'Sao luu Ghi Toa');   // chọn cả ổ đĩa (D:\) → tạo thư mục riêng bên trong
  if (inAppDir(nd)) return { err: 'Không chọn được thư mục này vì đây là thư mục cài app (' + appDir() + ').\nMỗi lần cập nhật app, thư mục cài có thể bị xóa sạch, file sao lưu sẽ mất theo.\n\nHãy chọn hoặc tạo một thư mục khác, ví dụ: ' + path.join(path.parse(appDir()).root, 'Sao luu Ghi Toa') };
  if (!canWrite(nd)) return { err: 'Không ghi được vào thư mục "' + nd + '". Hãy chọn thư mục khác.' };
  let copied = 0;
  if (path.resolve(old) !== nd) {
    try { fs.readdirSync(old).filter(f => /^saoluu-.*\.json$/.test(f)).forEach(f => { try { fs.copyFileSync(path.join(old, f), path.join(nd, f), fs.constants.COPYFILE_EXCL); copied++; } catch (e) {} }); } catch (e) {}
  }
  const c = readCfg(); if (nd === defBackupDir()) delete c.backupDir; else c.backupDir = nd; writeCfg(c);
  return { ...bkInfo(), copied, old };
});
ipcMain.handle('backup:reset', () => { const c = readCfg(); delete c.backupDir; writeCfg(c); bkFell = false; return bkInfo(); });
ipcMain.handle('backup:open', () => { fs.mkdirSync(backupDir(), { recursive: true }); return shell.openPath(backupDir()); });
ipcMain.handle('app:version', () => app.getVersion());

// Đăng nhập Google: cửa sổ Google không cho đăng nhập bên trong app → mở trang đăng nhập trên trình duyệt mặc định,
// trang đó gửi giấy xác nhận của Google về đây qua 127.0.0.1 (chỉ trong máy này, kèm mã phiên ngẫu nhiên).
// trang đăng nhập Google: web.app (Firebase Hosting) trước, không vào được thì dùng GitHub Pages
const G_PAGES = ['https://ghi-toa-chi-thanh.web.app/google.html', 'https://chvlxdchithanh.github.io/ghi-toa-chi-thanh/google.html'];
async function gPage() {
  for (const u of G_PAGES) {
    try { const r = await fetch(u, { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(4000) }); if (r.ok) return u; } catch (e) {}
  }
  return G_PAGES[0];
}
const G_DONE = '<!DOCTYPE html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Xong</title>'
  + '<body style="font:18px system-ui,Segoe UI,Arial;display:flex;min-height:90vh;align-items:center;justify-content:center;background:#f3f5f8;color:#1d2430">'
  + '<div style="background:#fff;padding:28px 30px;border-radius:16px;box-shadow:0 6px 30px rgba(0,0,0,.08);text-align:center;max-width:420px">'
  + '<div style="font-size:40px;color:#137a3a">✓</div><b>Đã xong!</b><p>Quay lại app <b>Ghi Toa</b> để tiếp tục.<br>Có thể đóng thẻ này.</p></div>'
  + '<script>setTimeout(()=>window.close(),1500)</script></body></html>';
let gWait = null;
ipcMain.handle('google:login', (_e, opts) => new Promise((ok) => {
  if (gWait) gWait.stop('again');   // bấm lại: bỏ lần chờ cũ
  const st = require('crypto').randomBytes(16).toString('hex');
  let done = false;
  const srv = require('http').createServer((req, res) => {
    if (req.method !== 'POST' || req.url !== '/google') { res.writeHead(404); res.end(); return; }
    let body = '';
    req.on('data', (d) => { body += d; if (body.length > 50000) req.destroy(); });
    req.on('end', () => {
      const p = new URLSearchParams(body);
      if (p.get('st') !== st) { res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Phiên đăng nhập đã cũ — hãy bấm lại "Đăng nhập bằng Google" trong app.'); return; }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(G_DONE);
      finish({ id: p.get('id') || '', at: p.get('at') || '' });
      if (win && !win.isDestroyed()) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); }
    });
  });
  const timer = setTimeout(() => stop('timeout'), 10 * 60 * 1000);
  function finish(r) { if (done) return; done = true; clearTimeout(timer); gWait = null; setTimeout(() => { try { srv.close(); } catch (e) {} }, 500); ok(r); }
  function stop(err) { finish({ err }); }
  gWait = { stop };
  srv.on('error', () => stop('net'));
  srv.listen(0, '127.0.0.1', async () => {
    const url = (await gPage()) + '#for=pc&port=' + srv.address().port + '&st=' + st + (opts && opts.link ? '&link=1' : '');
    if (!done) shell.openExternal(url).catch(() => stop('net'));
  });
}));
ipcMain.handle('google:cancel', () => { if (gWait) gWait.stop('cancel'); });
// In toa: window.print() của Electron gửi lệnh in theo khổ giấy mặc định của máy in (thường A4) → toa A5 bị đặt giữa trang A4,
// in ra giấy A5 thì bị dồn xuống dưới / lệch. Gửi kèm đúng khổ giấy đã chọn trong phần mềm.
ipcMain.handle('win:print', (e, opts) => new Promise((ok) => {
  const pageSize = ['A4', 'A5'].includes(opts && opts.pageSize) ? opts.pageSize : 'A4';
  e.sender.print({ silent: false, printBackground: true, pageSize }, (success, reason) => {
    ok({ success, reason });
    if (win && !win.isDestroyed()) { win.focus(); win.webContents.focus(); }
  });
}));
// Lỗi của Electron trên Windows: sau hộp thoại confirm()/alert() các ô nhập không nhận bàn phím nữa.
// Trang gọi lệnh này ngay sau mỗi hộp thoại để trả lại bàn phím cho cửa sổ.
ipcMain.on('win:refocus', () => {
  if (!win || win.isDestroyed()) return;
  win.blur(); win.focus(); win.webContents.focus();
});

/* ================= TỰ CẬP NHẬT =================
   Windows: electron-updater đọc latest.yml trên GitHub Releases, tải ngầm bản cài, bấm "Khởi động lại" là cài đè.
   macOS: app không có chữ ký số Apple nên không dùng được bộ cập nhật của Apple → tự làm: tải file -macOS-Intel.zip,
   giải nén, khi bấm "Khởi động lại" thì một đoạn lệnh nhỏ chờ app tắt, thay gói .app cũ bằng bản mới rồi mở lại.
   Trạng thái gửi sang trang qua 'upd:state': checking | none | downloading | ready | manual | error. */
const REPO = 'chvlxdchithanh/ghi-toa-chi-thanh';
const UPD = { state: 'idle', busy: false };
const updSend = (s) => { Object.assign(UPD, s); if (win && !win.isDestroyed()) win.webContents.send('upd:state', { ...s }); return s; };
const verGt = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };
let winUpdater = null;
function winUpdaterInit() {
  if (winUpdater) return winUpdater;
  const { autoUpdater } = require('electron-updater');
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;   // không bấm khởi động lại thì lần tắt app sau tự cài
  autoUpdater.on('update-available', (i) => updSend({ state: 'downloading', version: i.version, percent: 0 }));
  autoUpdater.on('update-not-available', () => updSend({ state: 'none' }));
  autoUpdater.on('download-progress', (p) => updSend({ state: 'downloading', version: UPD.version, percent: Math.round(p.percent || 0) }));
  autoUpdater.on('update-downloaded', (i) => updSend({ state: 'ready', version: i.version }));
  autoUpdater.on('error', (e) => updSend({ state: 'error', msg: String(e && e.message || e).slice(0, 200) }));
  return (winUpdater = autoUpdater);
}
const macBundle = () => path.resolve(app.getPath('exe'), '..', '..', '..');   // …/Ghi Toa Chi Thanh.app
function macCanReplace() {
  const b = macBundle();
  if (!/\.app$/.test(b) || b.startsWith('/Volumes/') || b.includes('/AppTranslocation/')) return false;   // đang chạy từ file dmg / bị macOS cách ly
  try { fs.accessSync(path.dirname(b), fs.constants.W_OK); fs.accessSync(b, fs.constants.W_OK); return true; } catch (e) { return false; }
}
async function macCheck() {
  const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { 'User-Agent': 'GhiToa-ChiThanh' } });
  if (!r.ok) throw new Error('GitHub ' + r.status);
  const j = await r.json(), v = String(j.tag_name || '').replace(/^v/, '');
  if (!v || !verGt(v, app.getVersion())) return updSend({ state: 'none' });
  const asset = (j.assets || []).find(a => /-macOS-Intel\.zip$/.test(a.name));
  if (!asset || !macCanReplace()) return updSend({ state: 'manual', version: v, msg: macCanReplace() ? 'Không có file cập nhật' : 'Hãy kéo app vào thư mục Applications để tự cập nhật được' });
  if (UPD.state === 'ready' && UPD.version === v) return updSend({ state: 'ready', version: v });
  const dir = path.join(app.getPath('temp'), 'ghitoa-capnhat'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const zip = path.join(dir, 'banmoi.zip');
  updSend({ state: 'downloading', version: v, percent: 0 });
  const d = await fetch(asset.browser_download_url, { headers: { 'User-Agent': 'GhiToa-ChiThanh' } });
  if (!d.ok) throw new Error('Tải về lỗi ' + d.status);
  const total = +d.headers.get('content-length') || asset.size || 0, out = fs.createWriteStream(zip), rd = d.body.getReader();
  let got = 0, lastPct = -1;
  for (;;) { const { done, value } = await rd.read(); if (done) break; got += value.length;
    if (!out.write(Buffer.from(value))) await new Promise(ok => out.once('drain', ok));
    const pct = total ? Math.floor(got * 100 / total) : 0; if (pct !== lastPct) { lastPct = pct; updSend({ state: 'downloading', version: v, percent: pct }); } }
  await new Promise((ok, no) => out.end(e => e ? no(e) : ok()));
  const unz = path.join(dir, 'giainen');
  await new Promise((ok, no) => require('child_process').execFile('/usr/bin/ditto', ['-x', '-k', zip, unz], e => e ? no(e) : ok()));
  const newApp = fs.readdirSync(unz).find(f => f.endsWith('.app'));
  if (!newApp) throw new Error('File cập nhật không có ứng dụng');
  UPD.macNew = path.join(unz, newApp);
  return updSend({ state: 'ready', version: v });
}
function macInstall() {
  const sh = path.join(app.getPath('temp'), 'ghitoa-capnhat', 'caidat.sh');
  fs.writeFileSync(sh, `#!/bin/bash
APP="$1"; NEW="$2"; PID="$3"
for i in $(seq 1 120); do kill -0 "$PID" 2>/dev/null || break; sleep 0.5; done
rm -rf "$APP.cu"
if mv "$APP" "$APP.cu" && /usr/bin/ditto "$NEW" "$APP"; then rm -rf "$APP.cu"; else rm -rf "$APP"; mv "$APP.cu" "$APP"; fi
/usr/bin/xattr -dr com.apple.quarantine "$APP" 2>/dev/null
/usr/bin/open "$APP"
`, { mode: 0o755 });
  require('child_process').spawn('/bin/bash', [sh, macBundle(), UPD.macNew, String(process.pid)], { detached: true, stdio: 'ignore' }).unref();
  app.quit();
}
ipcMain.handle('upd:check', async () => {
  if (!app.isPackaged) return { state: 'none', dev: true };
  if (UPD.busy) return { state: UPD.state, version: UPD.version, percent: UPD.percent };
  UPD.busy = true;
  try {
    if (process.platform === 'win32') { updSend({ state: 'checking' }); const r = await winUpdaterInit().checkForUpdates(); if (!r || !r.updateInfo || !verGt(r.updateInfo.version, app.getVersion())) return updSend({ state: 'none' }); return { state: UPD.state, version: r.updateInfo.version, percent: UPD.percent }; }
    if (process.platform === 'darwin') { updSend({ state: 'checking' }); return await macCheck(); }
    return { state: 'manual' };
  } catch (e) { return updSend({ state: 'error', msg: String(e && e.message || e).slice(0, 200) }); }
  finally { UPD.busy = false; }
});
ipcMain.on('upd:install', () => {
  if (UPD.state !== 'ready') return;
  if (process.platform === 'win32') winUpdaterInit().quitAndInstall(true, true);
  else if (process.platform === 'darwin' && UPD.macNew) macInstall();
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

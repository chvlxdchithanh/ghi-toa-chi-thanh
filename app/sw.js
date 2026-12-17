// Bộ nhớ đệm để bản web (PWA) mở được cả khi mất mạng.
// Đổi VERSION mỗi lần phát hành để điện thoại tải bản mới.
const VERSION = 'ghitoa-2.0.7';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './lib/html2canvas.min.js', './lib/firebase/firebase-app.js', './lib/firebase/firebase-auth.js', './lib/firebase/firebase-firestore.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Trang chính: lấy bản mới trên mạng trước, mất mạng thì dùng bản đã lưu.
// Ảnh / biểu tượng: dùng bản đã lưu trước. Không đụng tới yêu cầu gửi ra ngoài (AI…).
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  // thư viện Firebase (đăng nhập / đồng bộ): lưu lại để mất mạng vẫn mở được
  if (req.url.startsWith('https://www.gstatic.com/firebasejs/')) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => { if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); } return r; })));   // chỉ lưu khi tải thành công
    return;
  }
  if (new URL(req.url).origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    // no-cache: luôn hỏi lại máy chủ (GitHub Pages cho trình duyệt giữ bản cũ 10 phút)
    e.respondWith(fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' })
      .then(r => {
        if (r.redirected) return Response.redirect(r.url, 302);   // trang điều hướng không nhận phản hồi đã chuyển hướng
        const copy = r.clone(); caches.open(VERSION).then(c => c.put('./index.html', copy)); return r;
      })
      .catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});

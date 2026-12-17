/**
 * SAO LƯU TỰ ĐỘNG — Ghi Toa VLXD Chí Thành → Google Drive
 *
 * Mỗi ngày đọc dữ liệu của TẤT CẢ tài khoản trong Firebase (dự án ghi-toa-chi-thanh),
 * lưu mỗi tài khoản thành 1 file .json vào Google Drive:
 *     Sao luu Ghi Toa / 2026-12-17 / saoluu-chithanh-<email>-2026-12-17.json
 * File có đúng định dạng của nút "Tải file sao lưu" trong app → khôi phục bằng
 * app: Cài đặt → Khôi phục từ file.
 *
 * Tiết kiệm lượt đọc Firebase: lần đầu (và mỗi 30 ngày, nếu dữ liệu chưa quá nhiều) đọc toàn bộ;
 * các ngày khác chỉ đọc những bản ghi thay đổi từ lần trước. Bản đầy đủ mới nhất của mỗi tài khoản
 * được giữ trong thư mục "_trang-thai (dung xoa)".
 *
 * Phải chạy bằng Gmail SỞ HỮU dự án Firebase (xem HUONG-DAN.md).
 * Cài đặt: chọn hàm caiDatChayHangNgay → bấm Chạy (một lần).
 */

// ===== CÀI ĐẶT (có thể sửa) =====
const PROJECT = 'ghi-toa-chi-thanh';     // mã dự án Firebase
const THU_MUC = 'Sao luu Ghi Toa';       // thư mục trên Google Drive
const GIU_NGAY = 30;                     // giữ bản sao lưu của bao nhiêu ngày gần nhất
const GIO_CHAY = 2;                      // chạy lúc mấy giờ sáng (giờ Việt Nam)
const DOC_LAI_TOAN_BO_SAU = 30;          // bao nhiêu ngày thì đọc lại toàn bộ một lần
const TOI_DA_DOC_TOAN_BO = 30000;        // tài khoản có nhiều bản ghi hơn số này thì không tự đọc lại toàn bộ (tránh hết lượt đọc miễn phí)

// ===== KHÔNG CẦN SỬA PHẦN DƯỚI =====
const COLS = ['products', 'customers', 'invoices', 'payments'];
const PAD = 12 * 3600e3;                 // trừ hao 12 giờ phòng đồng hồ các máy lệch nhau (giống app)
const BASE = 'https://firestore.googleapis.com/v1/projects/' + PROJECT + '/databases/(default)/documents';
const TZ = 'Asia/Ho_Chi_Minh';

/** Chạy một lần: hẹn giờ chạy mỗi ngày, rồi sao lưu thử ngay. */
function caiDatChayHangNgay() {
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'saoLuuNgay')
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('saoLuuNgay').timeBased().everyDays(1).atHour(GIO_CHAY).inTimezone(TZ).create();
  Logger.log('Đã hẹn giờ: mỗi ngày khoảng ' + GIO_CHAY + '–' + (GIO_CHAY + 1) + ' giờ sáng. Sao lưu thử ngay bây giờ…');
  saoLuuNgay();
}

/** Tắt sao lưu tự động. */
function tatSaoLuuTuDong() {
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'saoLuuNgay')
    .forEach(t => ScriptApp.deleteTrigger(t));
  Logger.log('Đã tắt sao lưu tự động.');
}

/** Sao lưu tất cả tài khoản (hàm được hẹn giờ chạy mỗi ngày). */
function saoLuuNgay() {
  const t0 = Date.now();
  const root = thuMuc_(DriveApp.getRootFolder(), THU_MUC);
  const trangThai = thuMuc_(root, '_trang-thai (dung xoa)');
  const ngay = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  const homNay = thuMuc_(root, ngay);
  const emails = layEmail_();
  const uids = layTaiKhoan_();
  const dong = [], loi = [];
  if (!uids.length) dong.push('Không thấy tài khoản nào có dữ liệu.');
  uids.forEach(uid => {
    const ai = emails[uid] || uid;
    if (Date.now() - t0 > 4.5 * 60e3) { dong.push(ai + ': chưa kịp sao lưu, để lần sau (hết thời gian chạy)'); return; }
    try {
      const r = saoLuu1_(uid, trangThai);
      const ten = String(ai).replace(/[^\w@.\-]+/g, '_');
      ghiFile_(homNay, 'saoluu-chithanh-' + ten + '-' + ngay + '.json', JSON.stringify(r.data, null, 1), 'application/json');
      dong.push(ai + ': ' + r.data.invoices.length + ' toa, ' + r.data.customers.length + ' khách, '
        + r.data.payments.length + ' phiếu thu, ' + r.data.products.length + ' mặt hàng  (' + r.kieu + ', đọc ' + r.doc + ' bản ghi)');
    } catch (e) {
      const m = ai + ': LỖI — ' + (e && e.message || e);
      dong.push(m); loi.push(m);
    }
  });
  ghiFile_(homNay, '_tom-tat.txt', 'Sao lưu lúc ' + Utilities.formatDate(new Date(), TZ, 'HH:mm dd/MM/yyyy') + '\n\n' + dong.join('\n'), 'text/plain');
  xoaBanCu_(root);
  Logger.log(dong.join('\n'));
  if (loi.length) throw new Error('Có tài khoản sao lưu bị lỗi:\n' + loi.join('\n'));   // Google sẽ gửi email báo lỗi
}

// ---------- sao lưu 1 tài khoản ----------
function saoLuu1_(uid, thuMucTrangThai) {
  const tenTT = uid + '.json';
  const f = timFile_(thuMucTrangThai, tenTT);
  let st = f ? JSON.parse(f.getBlob().getDataAsString('UTF-8')) : null;
  const now = Date.now();
  let doc = 0, kieu;
  const tong = st ? COLS.reduce((n, c) => n + Object.keys(st.rec[c] || {}).length, 0) : 0;
  const docToanBo = !st || (now - (st.lastFull || 0) > DOC_LAI_TOAN_BO_SAU * 864e5 && tong <= TOI_DA_DOC_TOAN_BO);
  const thay = (c, t) => { t = +t || 0; if (t > (+st.since[c] || 0)) st.since[c] = Math.min(t, now + 60e3); };

  if (docToanBo) {
    st = { since: {}, lastFull: now, rec: {}, wipeT: 0 };
    COLS.forEach(c => {
      st.rec[c] = {};
      lietKe_('users/' + uid + '/' + c, d => {
        const j = str_(d, 'j'), t = num_(d, 't');
        if (j != null) { st.rec[c][idOf_(d)] = [t, j]; thay(c, t); }
        doc++;
      });
    });
    st.since.del = now;
    kieu = 'đọc toàn bộ';
  } else {
    COLS.forEach(c => {
      if (!st.rec[c]) st.rec[c] = {};
      truyVanSau_(uid, c, Math.max(0, Math.min(+st.since[c] || 0, now) - PAD), d => {
        const j = str_(d, 'j'), t = num_(d, 't');
        if (j != null) { st.rec[c][idOf_(d)] = [t, j]; thay(c, t); }
        doc++;
      });
    });
    // giấy báo xóa (app từ bản 2.0.5 để lại khi xóa toa / khách…)
    truyVanSau_(uid, 'del', Math.max(0, Math.min(+st.since.del || 0, now) - PAD), d => {
      const k = str_(d, 'k') || '', p = k.indexOf('/');
      thay('del', num_(d, 't')); doc++;
      if (p > 0 && st.rec[k.slice(0, p)]) delete st.rec[k.slice(0, p)][k.slice(p + 1)];
    });
    kieu = 'chỉ đọc phần thay đổi';
  }

  // cài đặt cửa hàng (tên, địa chỉ, mã QR, số toa…)
  let meta = {};
  const m = layDoc_('users/' + uid + '/meta/shop'); doc++;
  if (m && str_(m, 'j')) { try { meta = JSON.parse(str_(m, 'j')); } catch (e) {} }
  // "Xóa toàn bộ dữ liệu" trong app: bỏ các bản ghi có từ trước lúc xóa
  if (meta.wipe && +meta.wipe.t > (+st.wipeT || 0)) {
    (meta.wipe.cols || []).forEach(c => {
      const r = st.rec[c] || {};
      Object.keys(r).forEach(id => { if ((+r[id][0] || 0) <= +meta.wipe.t) delete r[id]; });
    });
    st.wipeT = +meta.wipe.t;
  }

  ghiFile_(thuMucTrangThai, tenTT, JSON.stringify(st), 'application/json');

  // dựng file sao lưu đúng định dạng của app
  const data = Object.assign({}, meta);
  COLS.forEach(c => {
    data[c] = [];
    const r = st.rec[c] || {};
    Object.keys(r).forEach(id => { try { data[c].push(JSON.parse(r[id][1])); } catch (e) {} });
  });
  data.saoLuuTuDong = { luc: new Date().toISOString(), taiKhoan: uid };
  return { data: data, doc: doc, kieu: kieu };
}

// ---------- Firestore (REST) ----------
function goi_(url, opt) {
  opt = opt || {};
  const o = {
    method: opt.method || 'get', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'X-Goog-User-Project': PROJECT },
  };
  if (opt.body) { o.contentType = 'application/json'; o.payload = JSON.stringify(opt.body); }
  for (let lan = 0; ; lan++) {
    const r = UrlFetchApp.fetch(url, o), code = r.getResponseCode();
    if (code < 300) return JSON.parse(r.getContentText() || '{}');
    if ((code === 429 || code >= 500) && lan < 4) { Utilities.sleep(2000 * (lan + 1)); continue; }
    if (code === 404 && opt.ok404) return null;
    let msg = r.getContentText();
    try { msg = JSON.parse(msg).error.message; } catch (e) {}
    throw new Error('Firebase báo lỗi ' + code + ': ' + String(msg).slice(0, 300));
  }
}
// liệt kê toàn bộ bản ghi của 1 nhóm (mỗi lần 300)
function lietKe_(duongDan, cb) {
  let tok = '';
  do {
    const r = goi_(BASE + '/' + duongDan + '?pageSize=300&mask.fieldPaths=j&mask.fieldPaths=t' + (tok ? '&pageToken=' + encodeURIComponent(tok) : ''));
    (r.documents || []).forEach(cb);
    tok = r.nextPageToken || '';
  } while (tok);
}
// các bản ghi có t > sau (thời điểm sửa)
function truyVanSau_(uid, col, sau, cb) {
  const r = goi_(BASE + '/users/' + uid + ':runQuery', { method: 'post', body: { structuredQuery: {
    from: [{ collectionId: col }],
    where: { fieldFilter: { field: { fieldPath: 't' }, op: 'GREATER_THAN', value: { integerValue: String(Math.floor(sau)) } } },
  } } });
  (Array.isArray(r) ? r : []).forEach(x => { if (x.document) cb(x.document); });
}
function layDoc_(duongDan) { return goi_(BASE + '/' + duongDan, { ok404: true }); }
// tài khoản có dữ liệu = có users/<uid>/meta/shop
function layTaiKhoan_() {
  const s = {};
  const r = goi_(BASE + ':runQuery', { method: 'post', body: { structuredQuery: {
    from: [{ collectionId: 'meta', allDescendants: true }], select: { fields: [{ fieldPath: '__name__' }] },
  } } });
  (Array.isArray(r) ? r : []).forEach(x => {
    const m = x.document && x.document.name.match(/\/documents\/users\/([^/]+)\/meta\//);
    if (m) s[m[1]] = 1;
  });
  return Object.keys(s);
}
// email của từng tài khoản (để đặt tên file); lỗi thì dùng mã tài khoản
function layEmail_() {
  const e = {};
  try {
    let tok = '';
    do {
      const r = goi_('https://identitytoolkit.googleapis.com/v1/projects/' + PROJECT + '/accounts:batchGet?maxResults=500' + (tok ? '&nextPageToken=' + encodeURIComponent(tok) : ''));
      (r.users || []).forEach(u => { if (u.email) e[u.localId] = u.email; });
      tok = r.nextPageToken || '';
    } while (tok);
  } catch (err) { Logger.log('Không lấy được email tài khoản (đặt tên file theo mã tài khoản): ' + err.message); }
  return e;
}
const idOf_ = d => d.name.split('/').pop();
const str_ = (d, f) => d.fields && d.fields[f] && d.fields[f].stringValue !== undefined ? d.fields[f].stringValue : null;
const num_ = (d, f) => { const v = d.fields && d.fields[f]; return v ? +(v.integerValue !== undefined ? v.integerValue : v.doubleValue) || 0 : 0; };

// ---------- Google Drive ----------
function thuMuc_(cha, ten) {
  const it = cha.getFoldersByName(ten);
  return it.hasNext() ? it.next() : cha.createFolder(ten);
}
function timFile_(thuMuc, ten) {
  const it = thuMuc.getFilesByName(ten);
  return it.hasNext() ? it.next() : null;
}
function ghiFile_(thuMuc, ten, noiDung, loai) {
  const cu = thuMuc.getFilesByName(ten);
  const moi = thuMuc.createFile(Utilities.newBlob(noiDung, loai || 'application/json', ten));
  while (cu.hasNext()) { const f = cu.next(); if (f.getId() !== moi.getId()) f.setTrashed(true); }
  return moi;
}
// bỏ vào Thùng rác các thư mục ngày cũ hơn GIU_NGAY ngày (Thùng rác Drive giữ thêm 30 ngày)
function xoaBanCu_(root) {
  const han = Utilities.formatDate(new Date(Date.now() - GIU_NGAY * 864e5), TZ, 'yyyy-MM-dd');
  const it = root.getFolders();
  while (it.hasNext()) {
    const f = it.next(), n = f.getName();
    if (/^\d{4}-\d{2}-\d{2}$/.test(n) && n < han) f.setTrashed(true);
  }
}

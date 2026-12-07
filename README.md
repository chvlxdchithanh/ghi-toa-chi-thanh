# Ghi Toa — VLXD Chí Thành

Phần mềm ghi toa (hóa đơn bán hàng) cho cửa hàng vật liệu xây dựng Chí Thành. Chạy trên **Windows**, **macOS (chip Intel)** và **điện thoại / iPad** (bản web cài lên màn hình chính), không cần Internet (trừ phần Trợ lý AI).

## ⬇️ Tải về

👉 **[Trang tải bản mới nhất](https://github.com/chvlxdchithanh/ghi-toa-chi-thanh/releases/latest)**

| Máy tính | File cần tải |
|---|---|
| Windows 10 / 11 | `…-Windows-Setup.exe` |
| macOS (Intel) | `…-macOS-Intel.dmg` |
| Không muốn cài (chạy bằng trình duyệt) | `…-BanChayNgay-KhongCanCai.zip` |
| 📱 iPhone, iPad, Android | Mở **https://chvlxdchithanh.github.io/ghi-toa-chi-thanh/** → Chia sẻ → *Thêm vào MH chính* (Android: ⋮ → *Cài đặt ứng dụng*) |

Hướng dẫn cài chi tiết có ngay trên trang tải.

## Chức năng

- **Ghi toa** theo 2 hình thức **Giao xe / Giao ghe**, mỗi hình thức một bảng giá; tự điền ĐVT, đơn giá, công nợ toa trước, đọc tổng tiền bằng chữ; in toa khổ A4 (chữ to, kín trang) hoặc A5 — chọn ngay cạnh nút In có địa chỉ cả 3 cửa hàng.
- **☁️ Tài khoản — dùng chung dữ liệu nhiều máy**: đăng nhập cùng một tài khoản trên máy tính, điện thoại, iPad thì tất cả dùng chung dữ liệu, sửa ở máy này máy kia thấy ngay; mất mạng vẫn dùng, có mạng tự gửi (Firebase).
- **Trang chính hiện tên từng khách**: bấm vào tên mở màn hình riêng của khách, chia **Giao xe / Giao ghe**, theo dõi (1) đồ đã kêu chưa giao, (2) đồ đã giao, (3) toa đã in / chưa in, (4) toa chưa trả tiền.
- **Hồ sơ khách hàng**: nhập trước thông tin, nợ toa trước, hình thức giao thường dùng.
- **Bảng giá riêng cho từng khách**: tách riêng cả bảng giá (giao xe + giao ghe) cho mỗi khách — sửa giá của khách này không ảnh hưởng khách khác hay bảng giá chung.
- **Tình trạng thanh toán**: nút "Trả đủ toa này" / "Trả hết nợ", tự báo *Đã nhận đủ tiền* hoặc *Trả thiếu …đ*, lọc toa trả thiếu trong danh sách.
- **Xem trước toa trước khi in**; mẫu toa **khung giống toa Excel** hoặc mẫu đơn giản; sửa tên cửa hàng 2 dòng, chọn in địa chỉ 1 hay cả 3 cửa hàng.
- **Lưu đồ** từng khách: ghi hàng giao theo ngày, thu/chi, số nợ chạy theo từng dòng; **in toa tổng hợp** theo khoảng ngày (giống sheet "Toa" trong Excel).
- **Nhập từ file Excel** dạng lưu đồ cũ (sheet "Lưu đồ" + "Báo giá") — không phải gõ lại.
- Danh sách toa, lọc theo ngày / hình thức / trạng thái giao; công nợ toàn bộ khách.
- Bảng giá sửa trực tiếp, in báo giá giao xe / giao ghe.
- **Chế độ tối**.
- **🎤 Nói để ghi toa / dán tin nhắn Zalo**: phần mềm tự điền khách, giao xe/ghe, hàng và số lượng vào toa ("3 khối 6 đá 1 2", "hai chục bao hà tiên", "khối rưỡi cát vàng"…).
  - **Không cần API key**: bộ đọc đơn hàng chạy ngay trong máy; nhận giọng nói miễn phí khi mở bằng Chrome/Edge, hoặc dùng đọc chính tả của máy (Windows + H / macOS bấm Fn hai lần).
  - **Có API key** (Gemini, Groq miễn phí; hoặc OpenAI): AI đọc đơn chính xác hơn, ghi âm ngay trong bản cài đặt, hỏi đáp về doanh thu, công nợ, soạn tin nhắc nợ.
- Sao lưu / khôi phục bằng file; bản cài đặt tự sao lưu mỗi ngày vào `Documents/Ghi toa Chi Thanh/Sao luu`.

## Cấu trúc mã nguồn

```
app/index.html      Toàn bộ giao diện + xử lý (HTML/CSS/JS, không thư viện ngoài)
main.js, preload.js Vỏ ứng dụng máy tính (Electron)
portable/           File khởi động cho bản "chạy ngay không cần cài"
build/icon.png      Biểu tượng ứng dụng
.github/workflows/  Tự động đóng gói Windows + macOS và đăng lên Releases
```

## Phát hành bản mới

1. Sửa `version` trong `package.json` (vd `1.2.0`).
2. Commit rồi tạo tag và đẩy lên:
   ```
   git tag v1.2.0
   git push origin main --tags
   ```
3. GitHub Actions tự build và đăng bản cài lên trang Releases (~10 phút).

Chạy thử trên máy có Node.js: `npm install` rồi `npm start`.

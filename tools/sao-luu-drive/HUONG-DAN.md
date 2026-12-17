# Tự động sao lưu tất cả tài khoản lên Google Drive

Mỗi ngày khoảng 2 giờ sáng, một đoạn mã nhỏ chạy trên máy chủ của Google (không cần bật máy tính):

- đọc dữ liệu của **tất cả tài khoản** đã đăng nhập vào app Ghi Toa (dự án Firebase `ghi-toa-chi-thanh`);
- lưu mỗi tài khoản thành 1 file vào Google Drive: `Sao luu Ghi Toa / 2026-12-17 / saoluu-chithanh-<email>-2026-12-17.json`;
- giữ 30 ngày gần nhất, thư mục cũ hơn tự bỏ vào Thùng rác.

File có **đúng định dạng của nút "Tải file sao lưu"** trong app. Khi cần lấy lại: tải file đó từ Drive về máy → app **Cài đặt → Khôi phục từ file**.

Miễn phí: không cần thẻ, không cần gói Blaze. Lần đầu đọc toàn bộ dữ liệu, các ngày sau chỉ đọc phần thay đổi, nên không tốn lượt đọc Firebase.

---

## Cài đặt (làm 1 lần, khoảng 5 phút)

> **Phải dùng Gmail đang sở hữu dự án Firebase** (Gmail đã dùng để tạo dự án `ghi-toa-chi-thanh` trên console.firebase.google.com). Gmail khác sẽ bị báo lỗi "không có quyền".

1. Mở **https://script.google.com** (đăng nhập đúng Gmail ở trên) → bấm **Dự án mới** (New project).
2. Bấm vào chữ **"Dự án không có tiêu đề"** ở trên cùng → đặt tên `Sao lưu Ghi Toa` → **Đổi tên**.
3. Bấm biểu tượng **bánh răng ⚙️ (Cài đặt dự án)** ở cột bên trái → tích ô **"Hiển thị tệp kê khai appsscript.json trong trình chỉnh sửa"**.
4. Bấm biểu tượng **< > (Trình chỉnh sửa)** ở cột bên trái:
   - Mở tệp **appsscript.json** → xóa hết → dán toàn bộ nội dung file `appsscript.json`.
   - Mở tệp **Code.gs** → xóa hết → dán toàn bộ nội dung file `Code.gs`.
   - Bấm **Lưu** (biểu tượng đĩa mềm, hoặc Ctrl + S).
5. Ở thanh phía trên, ô chọn hàm: chọn **`caiDatChayHangNgay`** → bấm **▶ Chạy**.
6. Google hỏi cấp quyền:
   - **Xem xét quyền** → chọn Gmail của anh/chị.
   - Hiện "**Google chưa xác minh ứng dụng này**" → bấm **Nâng cao** → **Đi tới Sao lưu Ghi Toa (không an toàn)**. Đây là mã của chính anh/chị, chỉ chạy trong tài khoản của anh/chị, không ai khác dùng được.
   - Bấm **Cho phép**.
7. Đợi khoảng 1 phút. Ở dưới hiện **Nhật ký thực thi**, có dòng tóm tắt từng tài khoản, ví dụ:
   `chithanh@gmail.com: 3000 toa, 200 khách, 500 phiếu thu, 125 mặt hàng (đọc toàn bộ, đọc 3826 bản ghi)`.
8. Mở **Google Drive** → thư mục **Sao luu Ghi Toa** → thư mục ngày hôm nay → thấy các file `.json` và file `_tom-tat.txt`.

Xong. Từ giờ mỗi ngày tự chạy. Nếu lần nào bị lỗi, Google sẽ **gửi email báo** về Gmail này.

---

## Câu hỏi thường gặp

**Muốn sao lưu ngay (không đợi tới sáng)?** Mở script.google.com → dự án Sao lưu Ghi Toa → chọn hàm `saoLuuNgay` → ▶ Chạy.

**Muốn tắt?** Chọn hàm `tatSaoLuuTuDong` → ▶ Chạy.

**Muốn giữ lâu hơn 30 ngày / đổi giờ chạy?** Sửa các số ở đầu file Code.gs (`GIU_NGAY`, `GIO_CHAY`) → Lưu → chạy lại `caiDatChayHangNgay`.

**Thư mục `_trang-thai (dung xoa)` là gì?** Bản đầy đủ mới nhất của từng tài khoản, để các ngày sau chỉ cần đọc phần thay đổi. Đừng xóa. Lỡ xóa thì lần chạy sau tự đọc lại toàn bộ.

**Lỗi thường gặp**

| Báo lỗi | Cách sửa |
|---|---|
| `Firebase báo lỗi 403 … permission` | Gmail đang dùng không phải chủ dự án Firebase. Dùng đúng Gmail chủ dự án; hoặc trên console.cloud.google.com → dự án ghi-toa-chi-thanh → **IAM** → thêm Gmail này với vai trò **Cloud Datastore Viewer**, **Firebase Authentication Viewer** và **Service Usage Consumer**. |
| `… API has not been used in project … or it is disabled` | Bấm vào đường link trong thông báo lỗi → **Bật (Enable)** → đợi 2 phút → chạy lại. |
| `Không lấy được email tài khoản` (trong nhật ký) | Không sao: file vẫn được sao lưu, chỉ đặt tên theo mã tài khoản thay vì email. |
| `chưa kịp sao lưu, để lần sau` | Quá nhiều tài khoản / dữ liệu trong 1 lần chạy; lần sau sẽ làm tiếp. |

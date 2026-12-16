## Tải về — chọn đúng file cho máy của bạn

| Máy tính | File cần tải |
|---|---|
| **Windows 10 / 11** | `GhiToa-ChiThanh-…-Windows-Setup.exe` |
| **macOS (chip Intel)** | `GhiToa-ChiThanh-…-macOS-Intel.dmg` |
| **Điện thoại / máy tính bảng Android** | `GhiToa-ChiThanh-…-Android.apk` |
| Không muốn cài đặt (chạy bằng trình duyệt) | `GhiToa-ChiThanh-…-BanChayNgay-KhongCanCai.zip` |

### Cài trên Windows
1. Bấm đúp file `.exe` vừa tải.
2. Nếu hiện **"Windows protected your PC"**: bấm **More info** → **Run anyway** (do phần mềm chưa mua chữ ký số, không phải virus).
3. Cài xong có biểu tượng **Ghi Toa Chí Thành** ngoài Desktop.

### Cài trên macOS (Intel)
1. Bấm đúp file `.dmg`, kéo biểu tượng **Ghi Toa Chi Thanh** vào thư mục **Applications**.
2. Lần đầu mở: vào Applications, **bấm chuột phải** vào ứng dụng → **Open** → **Open**.
   Nếu máy vẫn chặn: **System Settings → Privacy & Security** → kéo xuống bấm **Open Anyway**.
   Nếu báo *"bị hỏng / damaged"*: mở Terminal, chạy `xattr -cr "/Applications/Ghi Toa Chi Thanh.app"` rồi mở lại.

### Cài trên Android
1. Mở trang này trên điện thoại Android, bấm vào file `.apk` để tải về.
2. Tải xong bấm vào file. Nếu máy hỏi: cho phép **Cài ứng dụng không rõ nguồn gốc** (cho Chrome / trình duyệt đang dùng) → **Cài đặt**.
3. Nếu Google Play Protect cảnh báo: bấm **Vẫn cài đặt** (app không qua Google Play nên chưa được quét, không phải virus).
4. Mở app **Ghi Toa** → đăng nhập tài khoản đồng bộ để có dữ liệu.
5. Bản mới: app tự báo → bấm **Tải bản mới (Android)** → app tự tải và hiện bảng cài → bấm **Cài đặt** (lần đầu Android hỏi quyền "Cho phép từ nguồn này" cho Ghi Toa: bật lên rồi quay lại bấm lần nữa). Dữ liệu vẫn giữ nguyên.

### Chuyển dữ liệu từ máy cũ
Máy cũ: **Cài đặt → Tải file sao lưu**. Máy mới: **Cài đặt → Khôi phục từ file**.
Bản cài đặt tự sao lưu mỗi ngày vào thư mục `Documents/Ghi toa Chi Thanh/Sao luu`.

### Tự cập nhật (từ bản 1.7.0)
Đã cài bản 1.7.0 trở lên thì không cần tải tay nữa: khi có bản mới, app tự tải ngầm rồi hiện nút **Khởi động lại để cập nhật**.
Trên macOS, app phải nằm trong thư mục **Applications** thì mới tự cập nhật được. Các file `latest.yml`, `.blockmap` dùng cho việc tự cập nhật, không cần tải.

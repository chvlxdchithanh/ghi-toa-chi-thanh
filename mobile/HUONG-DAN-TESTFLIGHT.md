# Đưa app Ghi Toa lên iPhone bằng TestFlight

App đã được đóng gói sẵn. Mỗi lần ra bản mới, máy GitHub tự build bản iPhone.
Chỉ cần làm **một lần** các bước dưới đây để máy GitHub được phép đưa app lên TestFlight.

## Bước 1 — Đăng ký Apple Developer (99 USD/năm)

1. Trên iPhone, cài app **Apple Developer** từ App Store (đăng ký trong app nhanh và dễ hơn trên web).
2. Đăng nhập bằng Apple ID của cửa hàng. Apple ID phải bật **xác thực 2 lớp**.
3. Bấm **Enroll Now**, chọn **Individual / Sole Proprietor** (cá nhân), điền tên thật đúng như CCCD, rồi thanh toán 99 USD bằng thẻ Visa/Master.
4. Chờ Apple duyệt: thường vài giờ, có khi 1–2 ngày. Apple sẽ gửi email báo.

## Bước 2 — Lấy mã Team ID

Vào **developer.apple.com/account** → mục **Membership details** → chép **Team ID** (10 ký tự, ví dụ `AB12CD34EF`).

## Bước 3 — Đăng ký mã app

1. Vào **developer.apple.com/account/resources/identifiers** → bấm dấu **+**.
2. Chọn **App IDs** → **App**.
3. **Description**: `Ghi Toa`. **Bundle ID** chọn **Explicit**, điền đúng: `vn.chithanh.ghitoa`.
4. Bấm **Continue** → **Register**.

## Bước 4 — Tạo app trong App Store Connect

1. Vào **appstoreconnect.apple.com** → **Apps** → dấu **+** → **New App**.
2. Platforms: **iOS**. Name: `Ghi Toa Chí Thành`. Primary language: **Vietnamese**.
3. Bundle ID: chọn `vn.chithanh.ghitoa`. SKU: `ghitoa`. User Access: **Full Access**.
4. Bấm **Create**.

App **không** được đưa lên App Store công khai. Chỉ dùng mục TestFlight.

## Bước 5 — Tạo khóa API cho máy GitHub

1. App Store Connect → **Users and Access** → thẻ **Integrations** → **App Store Connect API** → **Team Keys**.
2. Bấm dấu **+**. Name: `GitHub`. Access: **Admin** (bắt buộc Admin để máy GitHub tự tạo chứng chỉ ký app).
3. Chép **Issuer ID** (ở trên cùng) và **Key ID**.
4. Bấm **Download** để tải file `AuthKey_XXXXXX.p8`. **Chỉ tải được 1 lần**, cất kỹ, không gửi cho ai.

## Bước 6 — Dán 4 mã bí mật vào GitHub

Vào **github.com/chvlxdchithanh/ghi-toa-chi-thanh** → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**. Tạo 4 secret:

| Name | Nội dung |
|---|---|
| `APPLE_TEAM_ID` | Team ID ở bước 2 |
| `ASC_KEY_ID` | Key ID ở bước 5 |
| `ASC_ISSUER_ID` | Issuer ID ở bước 5 |
| `ASC_KEY_P8` | Mở file `.p8` bằng Notepad, chép **toàn bộ** (cả dòng BEGIN / END) |

Không cần gửi các mã này cho ai, kể cả Claude. Chỉ dán vào GitHub.

Xong thì báo Claude để chạy bản đầu tiên lên TestFlight.

## Bước 7 — Cài app lên iPhone

1. App Store Connect → app **Ghi Toa Chí Thành** → thẻ **TestFlight** → **Internal Testing** → bấm **+** tạo nhóm (ví dụ `Cửa hàng`).
2. Thêm người dùng: người đó phải có trong **Users and Access** của App Store Connect. Mời họ bằng email Apple ID của họ; vai trò nào cũng được, ví dụ **Customer Support**. Tối đa 100 người.
3. Trên mỗi iPhone: cài app **TestFlight** từ App Store, mở email mời và bấm **View in TestFlight** → **Install**.
4. Mở app Ghi Toa, đăng nhập tài khoản đồng bộ như trên máy tính.

## Ghi chú

- Mỗi lần phát hành bản mới, bản iPhone tự lên TestFlight sau khoảng 15–30 phút. TestFlight báo có bản mới, bấm **Cập nhật**.
- Mỗi bản TestFlight dùng được **90 ngày**. Nếu 90 ngày không ra bản mới, nhờ Claude chạy lại bước build iPhone.
- Phải gia hạn Apple Developer 99 USD mỗi năm, nếu không thì app TestFlight ngừng chạy.

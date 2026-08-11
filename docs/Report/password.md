# Quên mật khẩu, đặt lại mật khẩu và đổi mật khẩu

**Trạng thái:** FE đã đồng bộ contract với Backend JWT đang chạy.

## Luồng quên mật khẩu

1. Người dùng nhập email tại `/forgot-password`.
2. FE gọi `POST /api/auth/forgot-password` với `{ "email": "user@example.com" }`.
3. BE luôn trả `204 No Content` để tránh dò tìm email đã đăng ký.
4. Người dùng mở liên kết `/reset-password?token=...` trong email.
5. FE lấy token, xóa token khỏi URL và hiển thị form mật khẩu mới.
6. FE gọi `POST /api/auth/reset-password` với `{ "token": "...", "newPassword": "..." }`.
7. Thành công `204` thì người dùng quay lại trang đăng nhập.

Luồng OTP cũ và các endpoint `send-otp`, `verify-otp`, `resend-otp` đã bị loại bỏ vì không tồn tại trong Backend.

## Đổi mật khẩu khi đã đăng nhập

```http
POST /api/users/me/change-password
Authorization: Bearer <accessToken>
Content-Type: application/json
```

```json
{
  "currentPassword": "CurrentPassword1!",
  "newPassword": "NewPassword1!",
  "currentRefreshToken": "<refreshToken hiện tại>"
}
```

BE trả `204 No Content` khi thành công.

Hành vi session:

- Revoke **các phiên khác** (refresh token khác).
- **Giữ** phiên hiện tại nhờ `currentRefreshToken`.
- FE **không** logout sau khi đổi mật khẩu thành công.
- Validation mật khẩu mới giống lúc tạo tài khoản (`validatePassword`).

## Validation phía FE

- Mật khẩu dài 8–100 ký tự.
- Bắt buộc chữ hoa, chữ thường, số và ký tự đặc biệt.
- Không cho khoảng trắng hoặc ký tự điều khiển.
- Xác nhận mật khẩu phải khớp; `confirmPassword` không gửi tới BE.
- Token reset phải tồn tại trước khi gửi request.

Backend vẫn phải validation độc lập và chỉ lưu password hash.

## Mock mode

Khi `VITE_AUTH_MODE=mock`, FE tạo một liên kết reset development trong `/auth/email/mock`. Mock không lưu password thô và không sử dụng mã OTP mặc định.

# Quên mật khẩu, đặt lại mật khẩu và đổi mật khẩu

**Trạng thái:** FE đã đồng bộ contract với Backend JWT đang chạy.

Luồng source hiện hành:

```text
Page → useForgotPassword/useResetPassword → Form
                                  └────────→ authPasswordService
                                             → password-recovery.dto.ts
                                             → AUTH_ENDPOINTS → apiClient → Backend
```

## Luồng quên mật khẩu

1. Người dùng nhập email tại `/forgot-password`.
2. FE gọi `POST /api/auth/forgot-password` với `{ "email": "user@example.com" }`.
3. BE trả thông tin thời hạn OTP và cooldown gửi lại như `{ "otpExpiresInMinutes": 5, "otpExpiresAt": "...", "resendAvailableAt": "..." }` và vẫn phải giữ response trung tính để tránh dò tìm email đã đăng ký.
4. FE lưu pending reset context trong `sessionStorage` rồi tự điều hướng sang `/reset-password`.
5. FE hiển thị countdown OTP, 6 ô nhập OTP, mật khẩu mới và nút gửi lại mã.
6. Nút gửi lại mã tại `/reset-password` bị khóa theo `resendAvailableAt`; khi hết cooldown, FE gọi lại `POST /api/auth/forgot-password` bằng email đã lưu.
7. FE gọi `POST /api/auth/reset-password` với `{ "otp": "123456", "newPassword": "..." }`.
8. Thành công `204` thì người dùng quay lại trang đăng nhập.

FE không dùng link token reset password nữa. OTP được gửi qua flow `forgot-password` và xác nhận trực tiếp ở `reset-password`.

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
- OTP reset phải đủ 6 chữ số trước khi gửi request.
- Countdown gửi lại OTP dùng `resendAvailableAt` do Backend trả để tránh spam request.

Backend vẫn phải validation độc lập và chỉ lưu password hash.

Auth chỉ gọi Backend thật. OTP không được hiển thị hoặc ghi log ở Frontend; người dùng nhận OTP qua kênh email do Backend cấu hình.

Password và confirm-password policy dùng chung nằm tại `src/utils/passwordValidation.ts`, được Auth và Profile cùng sử dụng. Email/register validation riêng nằm trong `features/auth/utils/authValidation.ts`.

Đổi mật khẩu khi đã đăng nhập đi qua `useChangePassword → changePasswordService → change-password.dto.ts → USER_ENDPOINTS.changePassword`. Kết quả verification chung nằm tại [Frontend architecture refactor](./frontend-architecture-refactor.md).

# Password Management (Forgot Password, OTP, Reset Password & Change Password)

**Developer:** Frontend Team  
**Date:** 2026-08-10  
**Status:** Done (Frontend Ready - Waiting for Backend OTP Endpoints)

## 1. Task Summary

Nâng cấp và chuẩn hóa toàn bộ luồng Authentication liên quan đến Quên mật khẩu, Xác minh OTP 6 số, Đặt lại mật khẩu (Reset Password) và Đổi mật khẩu (Change Password). Đảm bảo giao diện chuẩn TuteClass khớp 100% UI Reference, tích hợp validation chặt chẽ và chuẩn hóa hợp đồng API (API Contract) cho Backend.

## 2. Đã Thực Hiện (Implementation Checklist)

- [x] Mở rộng layout 960px thoáng đẹp, cập nhật CSS chuẩn TuteClass (màu nút cam `#e65100`, chữ cam eyebrow `XÁC MINH OTP`, ô nhập OTP 6 số).
- [x] Xây dựng màn hình Step 2: Xác minh OTP + Tạo mật khẩu mới theo đúng ảnh Reference 2.
- [x] Tích hợp bộ ô nhập OTP 6 chữ số tự động chuyển focus, hỗ trợ paste chuỗi 6 số, chặn ký tự không phải số và đếm ngược 60s gửi lại OTP.
- [x] Tích hợp Validation: Email format, OTP 6 số, Password Policy (8-100 ký tự, chữ hoa, chữ thường, số, ký tự đặc biệt) và Confirm Password khớp nhau trên FE.
- [x] Bổ sung các DTO types, error codes và hàm API service trong `authApi.ts` (hỗ trợ cả API thật lẫn Mock mode).
- [x] Kiểm tra và xác nhận tính chính xác của API Đổi mật khẩu (`POST /api/users/me/change-password`).

## 3. Cấu Trúc File & Module

```text
src/
├── features/auth/
│   ├── services/authApi.ts          # Thêm sendForgotPasswordOtp, verifyForgotPasswordOtp, resetPasswordWithToken, resendForgotPasswordOtp
│   ├── validation.ts                # Thêm validateOtp(), validateConfirmPassword()
│   └── types.ts                     # Thêm DTOs & Error codes cho OTP & Reset password
├── pages/public/
│   ├── ForgotPasswordPage.tsx       # Form 2 bước (Send OTP & Verify OTP + Reset Password)
│   └── ResetPasswordPage.tsx        # Route /reset-password kết nối flow OTP
└── shared/styles/main.css           # Styling layout 960px, OTP 6-box, Alert green banner, nút cam #e65100
```

## 4. Danh Sách Files Thay Đổi

### Created
- `docs/Report/password.md`

### Modified
- `src/features/auth/types.ts`
- `src/features/auth/validation.ts`
- `src/features/auth/services/authApi.ts`
- `src/shared/styles/main.css`
- `src/pages/public/ForgotPasswordPage.tsx`
- `src/pages/public/ResetPasswordPage.tsx`

## 5. Kiến Trúc & Luồng Dữ Liệu (Architecture & Data Flow)

```text
[UI Component: ForgotPasswordPage]
       │
       ├── Step 1: Input Email ──> [validateEmail] ──> [sendForgotPasswordOtp] ──> API /api/auth/forgot-password/send-otp
       │
       └── Step 2: OTP + New Password ──> [validateOtp & validatePassword]
                                                │
                                                ├── 1. [verifyForgotPasswordOtp] ──> API /api/auth/forgot-password/verify-otp (lấy resetToken)
                                                └── 2. [resetPasswordWithToken]  ──> API /api/auth/forgot-password/reset-password (gửi resetToken + newPassword)
```

## 6. Chi Tiết API Integration & Business Logic

| Chức năng | Status | Method | Endpoint | Auth | Request Payload | Response dự kiến |
|-----------|--------|--------|----------|------|-----------------|------------------|
| **Send OTP** | NEW / BE NEED IMPLEMENT | `POST` | `/api/auth/forgot-password/send-otp` | No | `{"email": "user@example.com"}` | `{"message": "Mã OTP đã được gửi", "expiresIn": 300}` |
| **Verify OTP** | NEW / BE NEED IMPLEMENT | `POST` | `/api/auth/forgot-password/verify-otp` | No | `{"email": "user@example.com", "otp": "123456"}` | `{"message": "OTP hợp lệ", "resetToken": "token"}` |
| **Reset Password** | NEW / BE NEED IMPLEMENT | `POST` | `/api/auth/forgot-password/reset-password` | No | `{"resetToken": "token", "newPassword": "..."}` | `{"message": "Đặt lại mật khẩu thành công"}` |
| **Resend OTP** | NEW / BE NEED IMPLEMENT | `POST` | `/api/auth/forgot-password/resend-otp` | No | `{"email": "user@example.com"}` | `{"message": "OTP đã gửi lại", "expiresIn": 300}` |
| **Change Password** | EXISTING | `POST` | `/api/users/me/change-password` | Yes (JWT / Session) | `{"currentPassword": "...", "newPassword": "..."}` | HTTP Status `204 No Content` |

### Chi Tiết Payloads Đề Xuất Cho Backend Triển Khai (Backend API Contracts)

#### 1. Send OTP (`POST /api/auth/forgot-password/send-otp`)
- **Request:**
  ```json
  {
    "email": "user@example.com"
  }
  ```
- **Response:**
  ```json
  {
    "message": "Nếu email tồn tại, mã OTP đã được gửi. Mã có hiệu lực trong 5 phút.",
    "expiresIn": 300
  }
  ```

#### 2. Verify OTP (`POST /api/auth/forgot-password/verify-otp`)
- **Request:**
  ```json
  {
    "email": "user@example.com",
    "otp": "123456"
  }
  ```
- **Response:**
  ```json
  {
    "message": "OTP hợp lệ",
    "resetToken": "4f9b8c2d-9e1a-4b7c-8d3e-2f1a0b9c8d7e"
  }
  ```

#### 3. Reset Password (`POST /api/auth/forgot-password/reset-password`)
- **Request:**
  ```json
  {
    "resetToken": "4f9b8c2d-9e1a-4b7c-8d3e-2f1a0b9c8d7e",
    "newPassword": "NewPassword1!"
  }
  ```
- **Response:**
  ```json
  {
    "message": "Đặt lại mật khẩu thành công"
  }
  ```

#### 4. Change Password (`POST /api/users/me/change-password`) - EXISTING
- **Request:**
  ```json
  {
    "currentPassword": "OldPassword1!",
    "newPassword": "NewPassword1!"
  }
  ```
- **Lưu ý:** `confirmPassword` chỉ kiểm tra ở Frontend, **không gửi `confirmPassword` lên API**.

## 7. Verification Results

- **Typecheck:** PASS (`npm run typecheck` - 0 errors)
- **Build:** PASS (`npm run build` - Đóng gói thành công)
- **Unit Tests:** PASS (82/82 tests passed)

## 8. Limitations & Blockers

- Cần phía Backend triển khai 4 Endpoints OTP (`send-otp`, `verify-otp`, `reset-password`, `resend-otp`).
- Phía Frontend đã có sẵn Mock mode (`VITE_AUTH_MODE=mock`) với mã OTP mặc định là `123456` để kiểm thử giao diện và luồng hoạt động mượt mà trong khi chờ Backend hoàn tất.

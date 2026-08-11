# Xác thực Frontend ↔ Backend

**Nguồn contract:** Swagger live `http://localhost:8080/swagger/v1/swagger.json`.

## Kiến trúc

```text
Page/Form
  → src/features/auth/services/authApi.ts
  → src/shared/services/apiClient.ts
  → Backend /api/auth hoặc /api/users
  → AuthProvider + route guard
```

API mode là mặc định bằng `VITE_AUTH_MODE=api`. Mock mode chỉ dùng cho phát triển offline.

## Cơ chế phiên đăng nhập

- BE trả access token và refresh token trong JSON.
- FE lưu token trong `sessionStorage`, không dùng cookie session.
- Axios gắn `Authorization: Bearer <accessToken>`.
- Khi request bảo vệ trả `401`, FE gọi `/api/auth/refresh`, lưu cặp token đã rotation rồi retry một lần.
- Refresh thất bại làm sạch token, AuthProvider và React Query cache.
- Password và token không được ghi vào log hoặc payload inspector.

```ts
interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: string;
  refreshTokenExpiresAt: string;
  user: {
    userId: string;
    fullName: string;
    email: string;
    roleName: string;
  };
}
```

## Endpoint và payload

| Chức năng | Method và endpoint | Body FE gửi | Response FE nhận |
|---|---|---|---|
| Đăng ký | `POST /api/auth/register` | `fullName`, `email`, `password`, `role` | `201 RegisterResponseDto` gồm `emailVerificationExpiresAt`, `resendAvailableAt` |
| Đăng nhập | `POST /api/auth/login` | `email`, `password` | `200 AuthResponse` |
| Làm mới token | `POST /api/auth/refresh` | `refreshToken` | `200 AuthResponse` |
| Đăng xuất | `POST /api/auth/logout` | `refreshToken` | `204` |
| Gửi email xác minh | `POST /api/auth/email-verification` | `email` | `200 { tokenExpiresInMinutes, tokenExpiresAt, resendAvailableAt }` |
| Xác minh email | `POST /api/auth/verify-email` | `token` | `204` |
| Quên mật khẩu | `POST /api/auth/forgot-password` | `email` | `200 { otpExpiresInMinutes, otpExpiresAt, resendAvailableAt }` |
| Đặt lại mật khẩu | `POST /api/auth/reset-password` | `otp`, `newPassword` | `204` |
| Google | `POST /api/auth/google` | `idToken`, `role?` | `200 AuthResponse` |
| Lấy hồ sơ/session | `GET /api/users/me` | Không có body, có Bearer | `200 UserProfileDto` |

## Luồng đăng ký thủ công

```text
/register
  → FE validation role/fullName/email/password/terms
  → POST /api/auth/register
  → nhận emailVerificationExpiresAt
  → /register/check-email
  → người dùng mở /verify-email?token=...
  → POST /api/auth/verify-email
  → 204
  → /login
```

- FE chỉ gửi role `Student` hoặc `Teacher`.
- `termsAccepted` và `confirmPassword` chỉ dùng ở FE.
- Verify email không tạo session; người dùng phải đăng nhập sau khi verify.
- Token xác minh trả thời hạn qua `tokenExpiresInMinutes` và `tokenExpiresAt`.
- Countdown gửi lại dùng `resendAvailableAt` do Backend trả để tránh spam request.

## Google

- FE dùng Google Identity Services để lấy ID token.
- UI dùng nút Google custom của FE và gọi `google.accounts.id.prompt()` khi người dùng bấm nút; không phụ thuộc iframe `renderButton` của Google.
- FE gửi `{ "idToken": "...", "role": "Student" | "Teacher" }` cho Google login/register khi user chọn role.
- BE chỉ dùng `role` nếu Google account chưa tồn tại; nếu user đã tồn tại, BE dùng role đang lưu trong DB.
- API mode cần `VITE_GOOGLE_CLIENT_ID` thuộc OAuth Client loại Web application và origin frontend phải nằm trong Authorized JavaScript origins.
- Register chỉ bật nút Google khi đã chọn role và đồng ý điều khoản; Login có selector role nhỏ cho trường hợp Google account lần đầu.
- `/auth/google/mock` và `/auth/callback` chỉ hoạt động trong mock mode.

## Logout

FE gửi refresh token hiện tại để BE revoke. Dù request thất bại do mạng, FE vẫn xóa token/session/cache cục bộ và báo cảnh báo về phiên phía server.

## Lỗi Backend

```ts
interface BackendProblemDetails {
  status?: number;
  title?: string;
  errors?: Record<string, string[]> | null;
}
```

FE ưu tiên `errors`, sau đó `title`. Các ánh xạ chính:

- `409` register: email đã tồn tại.
- `401` login có nội dung yêu cầu verify: tài khoản chưa xác minh.
- `401` refresh/profile: phiên hết hạn.
- `400` verify: token sai hoặc hết hạn.
- `400` reset: OTP sai hoặc hết hạn.

## Route FE

| Route | Mục đích |
|---|---|
| `/login` | Đăng nhập thủ công hoặc Google |
| `/register` | Đăng ký Student/Teacher |
| `/register/check-email` | Chờ và gửi lại email xác minh |
| `/verify-email` | Nhận token xác minh |
| `/forgot-password` | Yêu cầu mã OTP reset rồi tự chuyển sang reset |
| `/reset-password` | Đặt mật khẩu mới bằng OTP và gửi lại OTP theo cooldown |
| `/auth/google/mock` | Chọn Google account giả lập |
| `/auth/callback` | Hoàn tất Google mock |
| `/auth/email/mock` | Hộp thư development |

## Trạng thái tích hợp

- Auth, Profile và Health: có contract BE thật.
- Google/email thật: cần cấu hình dịch vụ ngoài để test tương tác hoàn chỉnh.
- Notifications: tiếp tục mock vì BE chưa có endpoint notification; `/api/communications` mới là skeleton.

## Kết quả kiểm thử ngày 11/08/2026

| Hạng mục | Kết quả thực tế |
|---|---|
| TypeScript FE | `npm run typecheck` và `npm run test:typecheck` đạt |
| Vitest FE | 14/14 file, 100/100 test đạt |
| ESLint | Không có lỗi; còn cảnh báo Fast Refresh có sẵn |
| Production build | `npm run build` đạt |
| Docker image FE | Build thành công với `VITE_AUTH_MODE=api` |
| Unit test BE tham chiếu | 50/50 test đạt |
| Live Docker Auth | Register Student/Teacher, login, profile, refresh rotation, bank và logout đạt |
| Google/email thật | Chưa xác nhận tương tác vì cần popup Google và quyền truy cập mailbox |

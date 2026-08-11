# Tài liệu bàn giao Auth FE–BE

Tài liệu contract hiện hành được duy trì tại [Authentication report](../Report/authentication.md) và [Password report](../Report/password.md).

Các điểm bắt buộc khi tích hợp:

- JWT được trả trong JSON và gửi bằng Bearer header.
- Login/Google/refresh trả `AuthResponse`.
- Register trả `201`, chưa tạo session, có `emailVerificationExpiresAt` và `resendAvailableAt`.
- Request email verification trả `{ tokenExpiresInMinutes, tokenExpiresAt, resendAvailableAt }`.
- Forgot password trả `{ otpExpiresInMinutes, otpExpiresAt, resendAvailableAt }`; reset password, verify email và logout trả `204 No Content`.
- Countdown gửi lại email/OTP phải dùng `resendAvailableAt` do Backend trả.
- Google login/register gửi thêm `role` khi user chọn role; Backend chỉ dùng role này khi Google account chưa tồn tại, còn user đã tồn tại thì dùng role trong DB.
- Notifications chưa có API Backend và vẫn chạy mock.

File `.docx` cùng thư mục là tài liệu lịch sử của contract mock/cookie cũ; không dùng file đó làm nguồn triển khai. Swagger live và hai báo cáo Markdown trên là nguồn chính xác.
# Tài liệu bàn giao xác thực Frontend ↔ Backend

> Cập nhật theo mã nguồn FE và BE ngày 11/08/2026. Swagger/OpenAPI của Backend là nguồn contract cuối cùng khi có thay đổi.

## 1. Phạm vi và trạng thái hiện tại

Frontend đang chạy API thật với cấu hình dùng chung:

```env
VITE_API_BASE_URL=http://localhost:8080
VITE_AUTH_MODE=api
VITE_NOTIFICATION_MODE=mock
VITE_GOOGLE_CLIENT_ID=<OAuth Client ID loại Web application>
```

- FE development chạy tại `http://localhost:3000`.
- Auth, Profile và Health đã gọi trực tiếp Backend.
- Notifications vẫn dùng mock vì Backend chưa có endpoint tương ứng.
- Google OAuth đã nối Google Identity Services và `/api/auth/google`, nhưng kiểm thử trọn luồng cần đăng ký `http://localhost:3000` trong Authorized JavaScript origins.
- Email verification và password reset đã gọi Backend/SMTP thật; khả năng thư đến hộp thư phụ thuộc cấu hình và dịch vụ SMTP.
- `.env` dùng chung được gửi riêng cho thành viên và không commit. Chỉ `.env.example` được commit.

## 2. Kiến trúc luồng Auth

```text
Page/Form
  → authApi.ts
  → apiClient.ts (Axios)
  → Backend http://localhost:8080
  → JSON/ProblemDetails
  → AuthProvider
  → Route guard và trang theo role
```

Các file chính:

| Thành phần | Vị trí | Trách nhiệm |
| --- | --- | --- |
| Auth Provider | `src/app/providers/AuthProvider.tsx` | Giữ `SessionUser`, khôi phục phiên, login/logout và xóa cache |
| Router/guard | `src/app/router.tsx`, `src/app/guards/RouteGuards.tsx` | Chặn guest/user sai role |
| Auth service | `src/features/auth/services/authApi.ts` | Chuẩn hóa payload, gọi endpoint Auth, ánh xạ lỗi và mock offline |
| Axios client | `src/shared/services/apiClient.ts` | Base URL, Bearer token, refresh rotation và retry `401` |
| Token storage | `src/shared/services/authTokenStorage.ts` | Đọc/ghi token trong `sessionStorage` |
| Validation | `src/features/auth/validation.ts` | Validation họ tên, email, mật khẩu, role và điều khoản |
| Google button | `src/features/auth/components/GoogleAuthButton.tsx` | Lấy Google ID token bằng Google Identity Services |

## 3. Cơ chế JWT và phiên đăng nhập

Backend trả JWT trong JSON. FE không sử dụng cookie session và không gửi `withCredentials: true`.

FE lưu trong `sessionStorage` với key `tuteclass.auth.tokens`:

```ts
interface StoredAuthTokens {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: string;
  refreshTokenExpiresAt: string;
}
```

Mọi endpoint cần xác thực được gửi kèm:

```http
Authorization: Bearer <accessToken>
```

Khi request nhận `401`, Axios chỉ retry một lần và gọi:

```http
POST /api/auth/refresh
Content-Type: application/json

{
  "refreshToken": "<refresh-token-hiện-tại>"
}
```

- Nhiều request cùng nhận `401` dùng chung một refresh request.
- AuthResponse mới thay thế cả access token và refresh token cũ.
- Refresh thất bại làm FE xóa token, user, React Query cache và đưa ứng dụng về trạng thái guest.
- Login, register, refresh, logout, Google, email verification và password recovery không tự kích hoạt refresh interceptor.
- FE không ghi password, access token, refresh token hoặc Google ID token ra log.

## 4. Contract dùng chung

### 4.1 AuthResponse Backend trả về

```ts
interface BackendAuthUser {
  userId: string;
  fullName: string;
  email: string;
  roleName: string;
}

interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: string;
  refreshTokenExpiresAt: string;
  user: BackendAuthUser;
}
```

FE ánh xạ:

```ts
interface SessionUser {
  id: string;          // user.userId
  fullName: string;
  email: string;
  role: 'student' | 'teacher' | 'admin'; // user.roleName được lowercase
  avatarUrl?: string;
}
```

Response thiếu trường bắt buộc hoặc có role ngoài `Student`, `Teacher`, `Admin` không được dùng để tạo session.

### 4.2 Lỗi Backend

FE hỗ trợ `ProblemDetails`:

```ts
interface BackendProblemDetails {
  status?: number;
  title?: string;
  errors?: Record<string, string[]> | null;
}
```

Thứ tự lấy thông báo:

1. Lỗi validation đầu tiên trong `errors`.
2. `title` do Backend trả.
3. Thông báo dự phòng của FE.

Lỗi mạng được hiển thị riêng, không giả thành lỗi validation.

## 5. Endpoint Auth và payload

### 5.1 Đăng ký thủ công

```http
POST /api/auth/register
Content-Type: application/json
```

Payload FE gửi:

```json
{
  "fullName": "Nguyễn Văn An",
  "email": "an@example.com",
  "password": "Password1!",
  "role": "Student"
}
```

- FE chuyển `student/teacher` thành `Student/Teacher`.
- FE không gửi `confirmPassword` hoặc `termsAccepted` vì hai trường này chỉ phục vụ validation giao diện.
- FE không cho gửi role `Admin`.

Response `201 Created` FE cần:

```json
{
  "userId": "uuid",
  "fullName": "Nguyễn Văn An",
  "email": "an@example.com",
  "roleName": "Student",
  "createdAt": "2026-08-11T00:00:00Z"
}
```

Đăng ký không tạo session. Sau `201`, FE gọi `POST /api/auth/email-verification` rồi chuyển tới `/register/check-email`.

Lỗi liên quan:

- `400`: validation hoặc role không hợp lệ.
- `409`: email đã tồn tại.
- Lỗi gửi email sau khi tài khoản đã tạo: FE vẫn tới check-email và hiển thị nút gửi lại.

### 5.2 Gửi hoặc gửi lại email xác minh

```http
POST /api/auth/email-verification
Content-Type: application/json

{
  "email": "an@example.com"
}
```

Backend trả `204 No Content`. Countdown 60 giây là kiểm soát UX của FE. Backend hiện tạo token xác minh hiệu lực một giờ và gửi link:

```text
http://localhost:3000/verify-email?token=<opaque-token>
```

### 5.3 Xác minh email

```http
POST /api/auth/verify-email
Content-Type: application/json

{
  "token": "<opaque-token>"
}
```

- FE đọc token rồi xóa query khỏi URL bằng navigation `replace`.
- Backend trả `204 No Content`, đánh dấu email đã xác minh và token đã sử dụng.
- Endpoint không trả user và không tạo JWT.
- FE chuyển về `/login` sau khi thành công.
- Token sai hoặc hết hạn trả `400`.

### 5.4 Đăng nhập thủ công

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "an@example.com",
  "password": "Password1!"
}
```

Thành công trả `200 AuthResponse`. FE lưu token và chuyển theo role:

| Role | Route mặc định |
| --- | --- |
| Student | `/student/profile` |
| Teacher | `/teacher/profile` |
| Admin | `/admin` |

Tài khoản chưa xác minh trả `401`; FE lưu email pending và chuyển tới `/register/check-email`. Sai thông tin đăng nhập hoặc tài khoản bị khóa cũng trả `401` nhưng hiển thị thông báo tương ứng từ Backend.

### 5.5 Khôi phục phiên khi reload

Nếu có token hợp lệ, FE gọi:

```http
GET /api/users/me
Authorization: Bearer <accessToken>
```

Nếu access token hết hạn, interceptor refresh trước rồi retry. Không có token thì FE giữ trạng thái guest.

### 5.6 Logout

```http
POST /api/auth/logout
Content-Type: application/json

{
  "refreshToken": "<refresh-token-hiện-tại>"
}
```

Backend trả `204 No Content`. FE luôn xóa token local, user và React Query cache trong `finally`, kể cả khi request logout lỗi mạng. Khi lỗi mạng, refresh token phía Backend có thể còn hiệu lực cho tới khi hết hạn hoặc bị thu hồi.

### 5.7 Google OAuth

API mode dùng Google Identity Services để lấy ID token, sau đó gửi:

```http
POST /api/auth/google
Content-Type: application/json

{
  "idToken": "<google-id-token>"
}
```

Backend trả `200 AuthResponse`.

- FE không gửi `intent`, `role`, `termsAccepted` hoặc `returnUrl` cho Backend.
- Google Client ID của FE phải khớp Client ID Backend dùng để verify token.
- Google account mới luôn được Backend tạo với role Student.
- Register Google chỉ bật khi chọn Student và đồng ý điều khoản.
- Teacher đăng ký thủ công; Google login của tài khoản Teacher đã tồn tại vẫn giữ role Backend trả về.
- Google popup là giao diện do Google quản lý, FE không tùy biến được.
- `http://localhost:3000` phải nằm trong Authorized JavaScript origins của OAuth Client loại Web application.

### 5.8 Quên và đặt lại mật khẩu

Yêu cầu gửi email:

```http
POST /api/auth/forgot-password
Content-Type: application/json

{
  "email": "an@example.com"
}
```

Backend trả `204 No Content`; FE luôn hiển thị thông báo trung lập để tránh dò email.

Link email mở:

```text
http://localhost:3000/reset-password?token=<opaque-token>
```

FE gửi:

```http
POST /api/auth/reset-password
Content-Type: application/json

{
  "token": "<opaque-token>",
  "newPassword": "NewPassword1!"
}
```

- FE không gửi `confirmPassword`.
- Thành công trả `204` và chuyển về login.
- Luồng OTP cũ đã bị loại bỏ.

## 6. Profile và Health đã kết nối

| Chức năng | Endpoint | Payload/response chính |
| --- | --- | --- |
| Lấy profile | `GET /api/users/me` | Bearer token, trả `UserProfile` |
| Cập nhật profile chung | `PUT /api/users/me` | `fullName`, `phone`, `dateOfBirth`, `schoolName`, `parentName`, `parentPhone` |
| Cập nhật ngân hàng Teacher | `PUT /api/users/me/bank` | `bankAccountNumber`, `bankName`, `bankAccountHolderName` |
| Avatar | `POST /api/users/me/avatar` | `multipart/form-data`, field `file` |
| Đổi mật khẩu | `POST /api/users/me/change-password` | `currentPassword`, `newPassword`; thành công `204` |
| Health | `GET /api/Health/ping` | Trả `message`, `timestampUtc` |

Thông tin ngân hàng không được gửi trong `PUT /api/users/me`. Nếu profile chung thành công nhưng bank thất bại, FE báo lưu một phần và tải lại profile.

Các endpoint quản lý session đã tồn tại trong Backend nhưng FE chưa sử dụng:

```text
GET    /api/users/me/sessions
DELETE /api/users/me/sessions/{sessionId}
POST   /api/users/me/sessions/revoke-others
```

## 7. Validation đăng ký phía FE

| Trường | Quy tắc hiện tại |
| --- | --- |
| Họ và tên | Unicode NFC; trim và gộp khoảng trắng; 2–50 ký tự; chỉ chữ Unicode, khoảng trắng và dấu `-` ở giữa; chặn số, emoji, HTML, tab, xuống dòng và ký tự điều khiển |
| Email | Trim, lowercase; tối đa 254 ký tự; hỗ trợ subdomain và `+alias`; chặn khoảng trắng, sai `@`, local/domain sai, dấu chấm liên tiếp và TLD sai |
| Mật khẩu | Giữ nguyên, không trim; 8–100 ký tự; có chữ hoa, chữ thường, số và ký tự đặc biệt; chặn khoảng trắng/ký tự điều khiển |
| Xác nhận mật khẩu | Bắt buộc và khớp chính xác mật khẩu |
| Role | Chỉ `student` hoặc `teacher` |
| Điều khoản | Phải đồng ý trước đăng ký thủ công hoặc Google registration |
| Submit | Có khóa chống double-submit |

Validation FE chỉ hỗ trợ trải nghiệm. Backend vẫn phải lặp lại validation, dùng unique index cho email chuẩn hóa, hash password và không tin role do client tự sửa.

## 8. Route FE

| Route | Mục đích | Chế độ |
| --- | --- | --- |
| `/login` | Đăng nhập thủ công/Google | API và mock |
| `/register` | Đăng ký thủ công/Google | API và mock |
| `/register/check-email` | Hướng dẫn kiểm tra email và gửi lại | API và mock |
| `/verify-email` | Nhận token xác minh | API và mock |
| `/forgot-password` | Yêu cầu link reset | API và mock |
| `/reset-password` | Đặt mật khẩu mới bằng token | API và mock |
| `/auth/google/mock` | Chọn Google account giả lập | Chỉ mock |
| `/auth/callback` | Hoàn tất Google mock | Chỉ mock |
| `/auth/email/mock` | Hộp thư development | Chỉ mock; API mode chuyển về login |
| `/student/profile` | Profile Student | Có session Student |
| `/teacher/profile` | Profile Teacher | Có session Teacher |
| `/admin` | Workspace Admin | Có session Admin |
| `/health` | Kiểm tra Backend | Công khai |

Route guard tiếp tục chặn profile/workspace khi không có session hoặc sai role.

## 9. Mock mode còn giữ lại

Bật offline bằng:

```env
VITE_AUTH_MODE=mock
```

Các key development trong `sessionStorage`:

```text
tuteclass.mock.session
tuteclass.oauth.request
tuteclass.email.pending.current
tuteclass.mock.registered.accounts
tuteclass.mock.password-reset.emails
```

- Mock account chooser và mock inbox được ghi rõ “Development only”.
- Mock registration Google account mới luôn là Student để không mô phỏng khác Backend.
- Mock không lưu password thô trong inbox/payload inspector và không hiển thị token ngoài link development cần thiết.
- Khi `VITE_AUTH_MODE=api`, các route Google mock bị vô hiệu hóa và mock inbox chuyển về login.

## 10. Chức năng chưa kết nối Backend

Notifications vẫn chạy mock với `VITE_NOTIFICATION_MODE=mock`. Các endpoint sau có nhánh code dự kiến nhưng chưa được gọi trong cấu hình hiện tại và chưa tồn tại trong Backend Auth/Class contract:

```text
/api/notifications
/api/notifications/unread-count
/api/notifications/{id}/read
/api/notifications/mark-all-read
/api/notifications/preferences
```

Các màn hình lớp học, khóa học, lịch học và dashboard ngoài Profile hiện vẫn là UI/dữ liệu mẫu nếu chưa có service API tương ứng.

## 11. Kết quả kiểm thử FE

Nguồn kiểm tra:

```text
npx vitest run
```

| Nhóm | Mô tả | Mong đợi | Kết quả thực tế | Trạng thái |
| --- | --- | --- | --- | --- |
| Validation | Boundary và định dạng họ tên, email, mật khẩu | Chặn dữ liệu sai, chuẩn hóa dữ liệu đúng | Validation trả đúng thông báo và dữ liệu chuẩn hóa | Pass |
| Register | Role, terms, confirm password, payload và double-submit | Chỉ gửi contract Backend, không tạo session | Payload đúng, chuyển check-email | Pass |
| Email verification | Gửi lại, token thiếu/sai/hết hạn/đã dùng/thay thế | Hiển thị đúng state và không tạo session trước verify | Luồng API/mock được phân nhánh đúng | Pass |
| Login/session | Login, tài khoản chưa verify và khôi phục phiên | Lưu AuthResponse hợp lệ, chuyển đúng role | Session và route guard hoạt động đúng | Pass |
| JWT refresh/logout | Bearer, refresh rotation, concurrent `401`, logout cleanup | Retry một lần, thay token, xóa phiên đúng | Axios/token storage đạt contract | Pass |
| Google | Button, Student registration, callback mock, returnTo an toàn | Gửi `idToken`; chặn Teacher registration | Contract và guard đạt | Pass |
| Password recovery | Forgot/reset bằng link token, không dùng OTP | Gửi payload đúng, `204` về login | Luồng đạt | Pass |
| Profile | Profile chung, bank riêng, avatar, đổi mật khẩu | Gọi đúng endpoint và payload | Service mapping đạt | Pass |
| Health | Ping Backend | Gọi `/api/Health/ping` | Response được ánh xạ đúng | Pass |

Kết quả được xác minh lại khi cập nhật tài liệu:

```text
Số file Vitest: 14/14 đạt
Số test:        100/100 đạt
```

Kiểm thử tương tác bên ngoài chưa được ghi Pass nếu chưa mở popup Google thành công hoặc chưa xác nhận email thực sự đến mailbox.

## 12. Trách nhiệm Backend cần duy trì

- Giữ JSON contract và mã trạng thái đúng Swagger.
- Validate lại toàn bộ input; không tin validation hoặc role từ FE.
- Lấy danh tính/role từ JWT cho endpoint được bảo vệ.
- Hash password an toàn; không lưu/log password thô.
- Chỉ lưu hash của email/reset token; token dùng một lần và có thời hạn.
- Rotate và revoke refresh token đúng lifecycle.
- Trả lỗi theo `ProblemDetails` có `status`, `title`, `errors` khi phù hợp.
- CORS cho phép origin FE development `http://localhost:3000`.
- Không trả password, token bí mật hoặc thông tin nội bộ trong lỗi/log phía client.

## 13. Nguồn đối chiếu

- Swagger live: `http://localhost:8080/swagger/v1/swagger.json`.
- OpenAPI snapshot: `openapi/openapi.json`.
- Generated types: `src/shared/api/generated/schema.d.ts`.
- Báo cáo chi tiết: `docs/Report/authentication.md`, `docs/Report/password.md`, `docs/Report/users-profile.md`.
- Mã FE là nguồn xác nhận hành vi hiện tại; Backend controller/Swagger là nguồn xác nhận endpoint và payload.

# Báo cáo triển khai Authentication Frontend

**Developer:** HuanNguyen454  
**Ngày cập nhật:** 10/08/2026  
**Trạng thái:** Hoàn thành ở FE mock và contract API; chờ BE triển khai endpoint thật

---

## 1. Task Summary

Phần Authentication Frontend được xây theo cấu trúc chung của dự án:

```text
Route/Page
  -> Feature component
  -> Feature service
  -> Axios client hoặc mock adapter
  -> AuthProvider
  -> Route guard và workspace theo role
```

Phạm vi đã thực hiện:

- Giao diện đăng ký theo theme Lam, responsive desktop/mobile.
- Đăng ký thủ công với validation tập trung.
- Luồng xác minh email sau đăng ký.
- Chặn đăng nhập tài khoản chưa xác minh.
- Đăng nhập/đăng ký Google OAuth ở FE, gồm mock account chooser và callback.
- Quản lý session, phân quyền Teacher/Student/Admin và điều hướng profile.
- Logout ở FE mock và contract logout cho API mode.
- Trang Điều khoản/Chính sách tạm để không dùng link rỗng.
- Unit/component test cho toàn bộ nhóm Auth.

Không sửa mã trong `BackEnd/`. Thư mục này chỉ được dùng để tham khảo mô hình dữ liệu và xác định phần API còn thiếu.

---

## 2. Mục đích của từng phần

| Phần | Mục đích | Route chính |
|---|---|---|
| Register thủ công | Thu thập role, họ tên, email và mật khẩu hợp lệ; tạo tài khoản ở trạng thái chờ xác minh | `/register` |
| Check email | Báo cho người dùng kiểm tra email, cho gửi lại sau cooldown và sửa email | `/register/check-email` |
| Verify email | Đổi token một lần thành tài khoản đã xác minh và phiên đăng nhập | `/verify-email?token=...` |
| Login thủ công | Xác thực email/mật khẩu; chặn tài khoản chưa verify | `/login` |
| Google OAuth | Khởi tạo đăng nhập/đăng ký qua Google; nhận session từ BE sau callback | `/auth/callback` |
| Google OAuth mock | Kiểm thử account chooser và payload khi chưa nối Google/BE thật | `/auth/google/mock` |
| Mock email inbox | Mở link xác minh trong môi trường development, không gửi email thật | `/auth/email/mock` |
| AuthProvider | Giữ user hiện tại, refresh session, login/logout và xóa cache khi mất phiên | Toàn ứng dụng |
| Route guard | Chặn guest vào trang riêng tư và chặn user truy cập sai role | `/teacher/*`, `/student/*`, `/admin/*` |
| Logout | Hủy session, xóa cache dữ liệu và đưa UI về trạng thái guest | Menu tài khoản |

Google registration được xem là đã xác minh email bởi nhà cung cấp. Vì vậy luồng này tạo session ngay, không đi qua trang check-email.

---

## 3. Module Structure

### 3.1 Feature và service

```text
src/features/auth/
├── components/
│   ├── GoogleAuthButton.tsx
│   ├── LoginForm.tsx
│   ├── RegisterForm.tsx
│   └── SessionControls.tsx
├── services/
│   └── authApi.ts
├── types.ts
└── validation.ts
```

- `components`: form và nút thao tác của nghiệp vụ Auth.
- `services/authApi.ts`: điểm duy nhất xử lý mock hoặc gọi Auth API thật.
- `types.ts`: request, response, session user và error code.
- `validation.ts`: chuẩn hóa và kiểm tra dữ liệu đăng ký dùng lại được.

### 3.2 Page theo URL

```text
src/pages/public/
├── LoginPage.tsx
├── RegisterPage.tsx
├── CheckEmailPage.tsx
├── VerifyEmailPage.tsx
├── MockEmailInboxPage.tsx
├── MockGoogleOAuthPage.tsx
├── AuthCallbackPage.tsx
└── LegalPlaceholderPage.tsx
```

### 3.3 Hạ tầng dùng chung

- `src/app/router.tsx`: khai báo route Auth và route guard.
- `src/app/providers/AuthProvider.tsx`: nguồn session cho toàn bộ React tree.
- `src/app/guards/RouteGuards.tsx`: `RequireGuest`, `RequireRole`, mapping role sang workspace.
- `src/shared/services/apiClient.ts`: Axios dùng `VITE_API_BASE_URL`, timeout 15 giây và `withCredentials: true`.
- `src/shared/styles/tokens.css`, `src/shared/styles/main.css`: token và style Lam.
- `public/assets/auth/register-illustration.png`: minh họa trang Register.

---

## 4. Luồng hoạt động

### 4.1 Đăng ký thủ công và xác minh email

```text
RegisterForm
  -> chuẩn hóa + validate ở FE
  -> POST /api/auth/register
  -> status: pending_verification
  -> /register/check-email
  -> POST /api/auth/email-verification/resend (nếu người dùng yêu cầu)
  -> người dùng mở /verify-email?token=...
  -> FE xóa token khỏi URL/history
  -> POST /api/auth/verify-email
  -> BE tạo cookie/session
  -> GET /api/auth/me
  -> /teacher/profile hoặc /student/profile
```

Điểm bắt buộc:

- Đăng ký thành công chưa được coi là đăng nhập thành công.
- `POST /api/auth/register` không được tạo session đã xác thực.
- Chỉ sau verify thành công, BE mới tạo session/cookie để `/api/auth/me` trả về user.
- Token có hiệu lực 24 giờ, dùng một lần.
- Resend có cooldown 60 giây, tối đa 5 lần/giờ; token mới thay thế token cũ.
- Đăng ký lại cùng email đang pending không tạo bản ghi user mới.

### 4.2 Login thủ công

```text
LoginForm
  -> lowercase/trim email
  -> POST /api/auth/login
  -> thành công: lưu session phía BE bằng cookie
  -> AuthProvider nhận SessionUser
  -> điều hướng theo role
```

Nếu mật khẩu đúng nhưng email chưa xác minh:

```text
POST /api/auth/login
  -> error code ACCOUNT_UNVERIFIED
  -> FE không tạo session
  -> /register/check-email
```

### 4.3 Google OAuth

```text
GoogleAuthButton
  -> lưu intent/role/returnTo an toàn trong sessionStorage
  -> browser GET /api/auth/google?... (API mode)
  -> BE chuyển sang Google
  -> Google trả về BE
  -> BE xác thực/tạo account/cookie
  -> BE redirect trình duyệt về /auth/callback
  -> FE gọi GET /api/auth/me
  -> điều hướng theo returnTo hợp lệ hoặc theo role
```

Quy tắc:

- Login Google không yêu cầu chọn role.
- Register Google bắt buộc role `teacher` hoặc `student` và phải đồng ý điều khoản.
- `returnTo` chỉ nhận local path bắt đầu bằng `/` và không bắt đầu bằng `//` để chống open redirect.
- Trang do Google sở hữu không được FE tùy biến. `/auth/google/mock` chỉ là công cụ development của TuteClass.
- API mode không cho sử dụng mock chooser.

### 4.4 Logout

```text
SessionControls
  -> AuthProvider.logout()
  -> POST /api/auth/logout (API mode) hoặc xóa mock session
  -> queryClient.clear()
  -> user = null
  -> navigate('/')
```

Trạng thái hiện tại:

- Mock mode: hoạt động, xóa key `tuteclass.mock.session`.
- FE API mode: đã gọi đúng `POST /api/auth/logout` với cookie qua `withCredentials`.
- BE tham khảo hiện chưa có endpoint Auth/logout hoàn chỉnh, nên logout thật còn chờ BE.

BE cần thu hồi refresh token/session, xóa cookie HttpOnly và trả `204 No Content`. Nếu BE trả lỗi, FE giữ trạng thái đăng nhập và hiển thị lỗi thay vì giả vờ logout thành công.

---

## 5. Validation đăng ký thủ công

Validation nằm ở cả component và service. Service kiểm tra lại để hạn chế việc bỏ qua form hoặc sửa dữ liệu bằng DevTools.

| Trường | Chuẩn hóa trước khi gửi | Quy tắc FE |
|---|---|---|
| `fullName` | Unicode NFC, trim đầu/cuối, gộp nhiều khoảng trắng thành một | 2–50 Unicode characters; chỉ chữ Unicode, dấu tiếng Việt, khoảng trắng và dấu `-` ở giữa các phần tên |
| `email` | Trim và lowercase | Tối đa 254 ký tự; một `@`; local tối đa 64; domain tối đa 253; không khoảng trắng/chấm liên tiếp; domain/TLD hợp lệ; hỗ trợ subdomain và `+alias` |
| `password` | Không trim, không biến đổi | 8–100 Unicode characters; có chữ hoa, chữ thường, số, ký tự đặc biệt; không có whitespace/control character |
| `confirmPassword` | Không gửi BE | Bắt buộc và khớp chính xác `password` |
| `role` | Không biến đổi | Chỉ `teacher` hoặc `student`; không cho đăng ký `admin` |
| `termsAccepted` | Boolean | Phải bằng `true` cho đăng ký thường và Google registration |

Các trường hợp bị chặn:

- Trống, chỉ có khoảng trắng, quá ngắn hoặc quá dài.
- Tên có số, emoji, HTML/script, dấu nháy, ký tự điều khiển, xuống dòng/tab.
- Tên có dấu gạch nối đầu/cuối hoặc nhiều dấu gạch nối liên tiếp.
- Email thiếu/thừa `@`, local/domain rỗng, khoảng trắng, dấu chấm đầu/cuối/liên tiếp, domain label sai.
- Email trùng không phân biệt hoa thường.
- Mật khẩu thiếu từng nhóm chữ hoa/chữ thường/số/ký tự đặc biệt.
- Mật khẩu có khoảng trắng/xuống dòng hoặc vượt giới hạn.
- Confirm password không khớp.
- Role bị sửa thành `admin` hoặc giá trị lạ.
- Chưa đồng ý điều khoản.
- Double-submit khi request đăng ký trước chưa hoàn tất.
- Lỗi mạng, rate limit và error contract từ BE được hiển thị qua `AuthApiError`.

Lưu ý bảo mật: validation FE chỉ phục vụ trải nghiệm và giảm request sai. BE phải kiểm tra lại toàn bộ, chuẩn hóa email giống FE, dùng unique index, ORM/truy vấn tham số và hash password an toàn. FE không gửi hoặc ghi log password vào payload inspector; dấu nháy trong password vẫn hợp lệ.

---

## 6. Quy ước API chung FE cần từ BE

### 6.1 Kết nối

| Cấu hình | Giá trị hiện tại |
|---|---|
| Base URL | `VITE_API_BASE_URL`, mặc định `http://localhost:8080` |
| Auth mode | `VITE_AUTH_MODE=mock` hoặc một giá trị khác để dùng API |
| Request body | JSON, trừ OAuth start là browser redirect GET |
| Session transport | Cookie HttpOnly/Secure do BE quản lý |
| Cross-origin cookie | FE đã đặt Axios `withCredentials: true`; BE phải cho phép credentials và origin FE cụ thể |
| Timeout FE | 15 giây |

BE không nên trả access token/refresh token trong JSON để FE lưu `localStorage`. Contract hiện tại dựa vào cookie HttpOnly.

### 6.2 Kiểu user dùng chung

```ts
interface SessionUser {
  id: string;
  fullName: string;
  email: string;
  role: 'student' | 'teacher' | 'admin';
  avatarUrl?: string;
}
```

Ví dụ JSON:

```json
{
  "id": "user-123",
  "fullName": "Nguyễn Minh Anh",
  "email": "minhanh@example.com",
  "role": "student",
  "avatarUrl": "https://cdn.example.com/avatar/user-123.jpg"
}
```

`avatarUrl` có thể bỏ qua. Các field còn lại là bắt buộc.

### 6.3 Error envelope

FE hiện đọc lỗi theo JSON top-level:

```json
{
  "code": "ACCOUNT_UNVERIFIED",
  "message": "Tài khoản chưa xác minh email."
}
```

Các code FE nhận biết:

| Code | Khi sử dụng |
|---|---|
| `VALIDATION_FAILED` | Payload không đạt validation ở BE |
| `EMAIL_ALREADY_REGISTERED` | Email đã thuộc tài khoản đã đăng ký |
| `INVALID_CREDENTIALS` | Email/mật khẩu không đúng |
| `ACCOUNT_UNVERIFIED` | Mật khẩu đúng nhưng email chưa xác minh |
| `ACCOUNT_SUSPENDED` | Tài khoản bị khóa/tạm ngưng |
| `EMAIL_VERIFICATION_INVALID` | Token thiếu hoặc không tồn tại |
| `EMAIL_VERIFICATION_EXPIRED` | Token quá 24 giờ |
| `EMAIL_VERIFICATION_USED` | Token đã dùng |
| `EMAIL_VERIFICATION_REPLACED` | Token cũ đã bị resend thay thế |
| `VERIFICATION_RESEND_COOLDOWN` | Gửi lại trước khi hết 60 giây |
| `OAUTH_FAILED` | Google OAuth/state/account mapping thất bại |
| `RATE_LIMITED` | Vượt giới hạn request; HTTP 429 cũng được FE map sang code này |
| `UNKNOWN` | Lỗi ngoài contract hoặc không nhận diện được |

---

## 7. Payload FE gửi và response FE cần nhận

### 7.1 Đăng ký thủ công

`POST /api/auth/register`

Request FE gửi sau khi chuẩn hóa:

```json
{
  "role": "student",
  "fullName": "Nguyễn Minh Anh",
  "email": "minhanh+student@example.com",
  "password": "Password1!",
  "termsAccepted": true
}
```

Không gửi `confirmPassword`.

Response FE cần:

```json
{
  "status": "pending_verification",
  "email": "minhanh+student@example.com",
  "resendAvailableAt": "2026-08-10T02:01:00.000Z"
}
```

Yêu cầu BE:

- Không trả password/password hash/token.
- Không tạo authenticated session tại bước này.
- Email trong response nên là email đã chuẩn hóa.
- `resendAvailableAt` là ISO 8601 hợp lệ.
- Nếu email đang pending, trả lại pending account hiện tại; không tạo user trùng và không tự gửi dồn dập.

### 7.2 Đăng nhập thủ công

`POST /api/auth/login`

Request:

```json
{
  "email": "minhanh@example.com",
  "password": "Password1!"
}
```

Response thành công: trả trực tiếp `SessionUser` và set cookie session.

```json
{
  "id": "user-123",
  "fullName": "Nguyễn Minh Anh",
  "email": "minhanh@example.com",
  "role": "student"
}
```

Tài khoản chưa verify phải trả lỗi, ví dụ:

```json
{
  "code": "ACCOUNT_UNVERIFIED",
  "message": "Tài khoản chưa xác minh email."
}
```

### 7.3 Đọc session hiện tại

`GET /api/auth/me`

- Request không có body; browser tự gửi cookie.
- Thành công: trả trực tiếp `SessionUser`.
- Không có/hết session: trả `401`; FE đặt user về `null` và xóa React Query cache.

### 7.4 Gửi lại email xác minh

`POST /api/auth/email-verification/resend`

Request:

```json
{
  "email": "minhanh@example.com"
}
```

Response:

```json
{
  "status": "sent",
  "email": "minhanh@example.com",
  "resendAvailableAt": "2026-08-10T02:02:00.000Z"
}
```

Yêu cầu BE:

- Trả response trung tính cho email không tồn tại để tránh dò tài khoản.
- Cooldown 60 giây và tối đa 5 resend/giờ.
- Token mới làm token active cũ thành `replaced`.
- Chỉ email đang pending mới cần gửi mail thật.

### 7.5 Xác minh email

Link trong email trỏ về FE:

```text
https://<frontend-origin>/verify-email?token=<opaque-one-time-token>
```

FE đọc token, xóa query khỏi browser history, sau đó gửi:

`POST /api/auth/verify-email`

```json
{
  "token": "opaque-one-time-token"
}
```

Response:

```json
{
  "status": "verified",
  "user": {
    "id": "user-123",
    "fullName": "Nguyễn Minh Anh",
    "email": "minhanh@example.com",
    "role": "student"
  }
}
```

BE đồng thời phải set cookie session. Ngay sau response này FE gọi `GET /api/auth/me`; nếu endpoint đó chưa thấy session thì FE báo verify thất bại và không vào profile.

### 7.6 Khởi tạo Google OAuth

API mode chuyển cả trình duyệt đến:

```http
GET /api/auth/google?intent=register&returnUrl=https%3A%2F%2Ffrontend.example.com%2Fauth%2Fcallback&role=student
```

Query FE gửi:

| Field | Bắt buộc | Giá trị |
|---|---|---|
| `intent` | Có | `login` hoặc `register` |
| `returnUrl` | Có | `<frontend-origin>/auth/callback` |
| `role` | Register: có; Login: không cần | `teacher` hoặc `student` |

`termsAccepted` và `returnTo` được FE giữ tạm trong `sessionStorage`; chúng không nằm trong URL gọi BE hiện tại. BE không được tin riêng checkbox FE cho ràng buộc pháp lý nếu hệ thống cần lưu bằng chứng đồng ý điều khoản; khi đó hai bên cần mở rộng contract có version/timestamp riêng.

Sau khi Google/BE xử lý thành công:

- BE set cookie session.
- BE redirect browser về `returnUrl`.
- FE callback gọi `GET /api/auth/me` để lấy `SessionUser`.

Khi thất bại, callback FE hiểu các query phổ biến:

```text
/auth/callback?error=access_denied
/auth/callback?error_description=<message>
```

### 7.7 Logout

`POST /api/auth/logout`

- Không có request body.
- Browser gửi cookie hiện tại.
- Response khuyến nghị: `204 No Content`.
- BE phải revoke refresh token/session và gửi `Set-Cookie` làm hết hạn auth cookie.

### 7.8 Mock Google payload inspector

Phần này chỉ dùng development, không phải contract HTTP. Request preview:

```json
{
  "intent": "register",
  "role": "student",
  "termsAccepted": true,
  "returnUrl": "http://localhost:8081/auth/callback",
  "returnTo": "/student/profile"
}
```

Mock result preview:

```json
{
  "provider": "google",
  "intent": "register",
  "isNewAccount": true,
  "account": {
    "id": "google-new-minh",
    "fullName": "Nguyễn Minh Anh",
    "email": "minhanh.google@example.com"
  },
  "user": {
    "id": "mock-google-google-new-minh",
    "fullName": "Nguyễn Minh Anh",
    "email": "minhanh.google@example.com",
    "role": "student"
  }
}
```

Inspector không hiển thị password hoặc token.

---

## 8. Route và phân quyền

| Route | Điều kiện | Hành vi |
|---|---|---|
| `/login` | Guest | User đã đăng nhập bị chuyển về workspace |
| `/register` | Guest | User đã đăng nhập bị chuyển về workspace |
| `/register/check-email` | Guest | Hiện email che bớt và resend |
| `/verify-email` | Public | Xử lý token; thành công tạo session |
| `/auth/google/mock` | Chỉ mock mode | API mode hiển thị không khả dụng |
| `/auth/email/mock` | Guest + mock mode | Inbox development |
| `/auth/callback` | Public | Hoàn tất OAuth và refresh session |
| `/teacher/*` | Authenticated Teacher | Sai role đi `/forbidden` |
| `/student/*` | Authenticated Student | Sai role đi `/forbidden` |
| `/admin/*` | Authenticated Admin | Register không thể tự tạo Admin |

Guest truy cập trang riêng tư được chuyển về `/login?returnTo=<local-path>`. Sau login/OAuth, FE chỉ sử dụng `returnTo` nếu đó là local path an toàn.

---

## 9. Bảng kiểm thử FE

Lần chạy mới nhất cho riêng Auth:

```text
npx vitest run tests/features/auth --reporter=dot
Test Files: 9 passed
Tests:      78 passed
```

| Nhóm | Tình huống đã test | Kết quả |
|---|---|---|
| Full name validation | NFC, gộp khoảng trắng, boundary 2/50, tiếng Việt, hyphen đúng/sai, số, emoji, HTML, dấu nháy, control character | Pass |
| Email validation | Trim/lowercase, `+alias`, subdomain, boundary 254, nhiều dạng email sai, duplicate khác hoa thường | Pass |
| Password validation | Boundary 8/100, thiếu từng nhóm ký tự, whitespace, control character, dấu `'`/`"` hợp lệ | Pass |
| RegisterForm | Policy password, confirm mismatch, terms, role Student, payload không có confirm, khóa double-submit | Pass |
| Register service | Pending không tạo session, duplicate email, pending duplicate, chống role/terms bị sửa runtime | Pass |
| Login thủ công | Credential đúng/sai, pending account trả `ACCOUNT_UNVERIFIED`, không tạo session và chuyển check-email | Pass |
| Check-email | Mask email, countdown resend, thiếu pending context, form resend trung tính | Pass |
| Verify email | Success theo role, token thiếu/sai/hết hạn/đã dùng/bị thay thế, token một lần, refresh session | Pass |
| Resend | Cooldown 60 giây, token mới thay token cũ, giới hạn 5 lần/giờ | Pass |
| Mock inbox | Chỉ mock mode, mở link verify, không lộ password | Pass |
| Google button | Login không cần role; register bắt buộc role/terms; payload đúng | Pass |
| Google chooser | Teacher/Student/Admin khi login, role Register, payload mở/đóng, cancel, state sai | Pass |
| OAuth callback | Success, provider error, thiếu account, refresh failure, retry/back, safe `returnTo` | Pass |
| Session/logout service | Tạo và xóa mock session; API URL/flow đã được đối chiếu | Pass ở mock; BE logout pending |

Các file test:

- `tests/features/auth/validation.test.ts`
- `tests/features/auth/RegisterForm.test.tsx`
- `tests/features/auth/LoginUnverified.test.tsx`
- `tests/features/auth/EmailVerificationPages.test.tsx`
- `tests/features/auth/GoogleAuthButton.test.tsx`
- `tests/features/auth/MockGoogleOAuthPage.test.tsx`
- `tests/features/auth/AuthCallbackPage.test.tsx`
- `tests/features/auth/AuthCallbackRefreshFailure.test.tsx`
- `tests/features/auth/authApi.test.ts`

Quality gate đã ghi nhận cho implementation hiện tại:

| Lệnh | Kết quả | Ghi chú |
|---|---|---|
| `npm run typecheck` | Pass | TypeScript production |
| `npm run test:typecheck` | Pass | TypeScript test |
| `npm test` | Pass, 11 files/82 tests | Toàn bộ test suite tại lần kiểm tra hoàn thiện tính năng |
| `npm run lint` | Pass với 0 error | Còn 4 warning Fast Refresh có sẵn |
| `npm run build` | Pass | Còn warning asset `/solution_background_2.png` và chunk UI > 500 kB |

Vitest hiện có cảnh báo Ant Design rằng prop `Alert.message` đã deprecated; cảnh báo không làm test thất bại nhưng nên đổi sang `title` khi nâng cấp UI.

---

## 10. Việc BE cần triển khai để tích hợp thật

| Ưu tiên | Hạng mục BE | Tiêu chí hoàn thành |
|---|---|---|
| 1 | Register/Login/Me | Đúng JSON contract, normalized unique email, password hash, cookie session |
| 2 | Verify/Resend email | Email thật, token hash một lần, TTL 24h, replace/cooldown/rate limit |
| 3 | Google OAuth | Start endpoint, state/PKCE phù hợp, callback BE, account linking, set cookie, redirect FE |
| 4 | Logout | Revoke refresh token/session, clear cookie, trả 204 |
| 5 | Error contract | `{ code, message }` ổn định và HTTP status phù hợp |
| 6 | OpenAPI | Thêm toàn bộ Auth DTO/endpoint vào Swagger để FE sinh type thay cho type viết tay |

Yêu cầu dữ liệu/bảo mật phía BE:

- Email unique theo dạng đã chuẩn hóa, so sánh không phân biệt hoa thường.
- Role register chỉ nhận Teacher/Student; Admin chỉ được cấp qua quy trình quản trị.
- Hash password bằng thuật toán chuyên dụng như Argon2id/bcrypt/PBKDF2; không dùng SHA-256 đơn thuần.
- Không log password, token xác minh, access token hoặc refresh token.
- Lưu hash của email-verification token thay vì token thô nếu có thể.
- Chống race condition ở duplicate register, verify và resend bằng transaction/unique constraint.
- CORS phải cho phép đúng origin FE và credentials; cookie production nên `HttpOnly`, `Secure` và cấu hình `SameSite` phù hợp topology triển khai.

---

## 11. Limitations / Blockers

- `BackEnd/` tham khảo có model user/refresh token nhưng chưa cung cấp đầy đủ Auth controller và các endpoint trong báo cáo.
- FE mock không gửi email thật và không kết nối Google thật.
- Terms/Privacy hiện là trang nội dung tạm; chưa phải văn bản pháp lý chính thức.
- Logout chưa có component/provider test riêng cho thao tác menu; service mock logout đã được test.
- Nút logout chưa có khóa double-click riêng.
- Logout hiện không xóa mọi state tạm của OAuth/pending verification; các state này không phải authenticated session nhưng có thể dọn thêm khi hardening.
- DTO Auth chưa được sinh từ OpenAPI vì Swagger tham khảo chưa có contract tương ứng.

---

## 12. Acceptance Status

- [x] Register UI theo theme Lam và responsive.
- [x] Validation thủ công ở form và service.
- [x] Đăng ký thường không tạo session trước verify.
- [x] Check-email, resend và mock inbox.
- [x] Verify một lần và chuyển đúng profile theo role.
- [x] Login tài khoản chưa verify bị chặn.
- [x] Google login/register mock đi qua chooser và callback.
- [x] Chống open redirect cho `returnTo`.
- [x] Mock không gửi request thật đến Google.
- [x] Logout mock xóa session và cache.
- [ ] BE triển khai endpoint Auth thật và cập nhật OpenAPI.
- [ ] Tích hợp email provider và Google OAuth production.
- [ ] Xác nhận logout API thật bằng integration/E2E test với BE.


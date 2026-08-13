# Authentication

**Date:** 2026-08-12
**Status:** Done

## Kiến trúc

```text
Auth Page → Auth Hook → Auth Component
                    └→ Use-case Service → types/dto/<use-case>.dto.ts
                                        → endpoint registry → apiClient → Backend
```

Auth chỉ dùng Backend thật; runtime mode flag và mock chooser/inbox/callback đã được loại bỏ.

Email/full-name/register validation và pending context storage nằm trong `features/auth/utils`. Password policy dùng chung với Profile nằm tại `src/utils/passwordValidation.ts`; Profile không import private Auth utility.

### Hook/service theo use case

| Use case | Hook | Service | DTO |
|---|---|---|---|
| Login | `useLogin` | `authLoginService` | `login.dto.ts` |
| Register | `useRegister` | `authRegistrationService` | `registration.dto.ts` |
| Check/verify email | `useCheckEmail`, `useVerifyEmail` | `authEmailVerificationService` | `email-verification.dto.ts` |
| Forgot/reset password | `useForgotPassword`, `useResetPassword` | `authPasswordService` | `password-recovery.dto.ts` |
| Google | `useGoogleAuth` | `googleIdentityService`, `authGoogleService` | `google-auth.dto.ts` |
| Session/logout | `AuthProvider` | `authSessionService` | `session.dto.ts` |

Các compatibility barrel `authService.ts`, `useEmailVerification.ts` và `usePasswordRecovery.ts` đã được xóa; source/test import trực tiếp service và hook theo use case.

### Phân loại Auth types

Auth là ngoại lệ duy nhất của rule type phẳng vì feature quản lý token, session, Google Identity và mapping dữ liệu bảo mật.

| Nhóm | Nội dung |
|---|---|
| `types/dto/*.dto.ts` | Request/response alias từ generated OpenAPI theo API use case |
| `types/models/*.models.ts` | Input, result, session và pending context nội bộ FE |
| `types/controllers/*.controllers.ts` | State/action contract theo flow giữa hook và component |
| `types/sdk/google-identity.types.ts` | Contract riêng của Google Identity SDK |
| `types/errors.ts` | Auth error code và `AuthApiError` |

Module bên trong Auth import trực tiếp file sở hữu type. `types/index.ts` chỉ export `LoginInput`, `SessionUser` và `UserRole` cho consumer bên ngoài; Backend DTO không đi qua public barrel. Trong service, dữ liệu gửi và nhận được đặt tên `requestDto`/`responseDto` trước khi mapper tạo domain model.

## Contract và session

| Chức năng | Endpoint constant |
|---|---|
| Login | `AUTH_ENDPOINTS.login` |
| Register | `AUTH_ENDPOINTS.register` |
| Refresh/logout | `AUTH_ENDPOINTS.refresh`, `AUTH_ENDPOINTS.logout` |
| Email verification | `AUTH_ENDPOINTS.requestEmailVerification`, `AUTH_ENDPOINTS.verifyEmail` |
| Forgot/reset password | `AUTH_ENDPOINTS.forgotPassword`, `AUTH_ENDPOINTS.resetPassword` |
| Google | `AUTH_ENDPOINTS.google` |
| Current user | `USER_ENDPOINTS.me` |

Axios gắn Bearer token. Khi request bảo vệ trả `401`, interceptor refresh rotation một lần, kiểm tra token/date, lưu cặp token mới rồi retry. Refresh thất bại xóa token và phát unauthorized event.

### Điều hướng lần đăng nhập đầu tiên

`POST /api/auth/login` và `POST /api/auth/google` trả `user.isFirstLogin`. Backend sở hữu giá trị này qua `Users.LastLoginAt`; FE không lưu hoặc tự thay đổi cờ.

- Teacher/Student đăng nhập lần đầu luôn vào Profile, bỏ qua `returnTo`.
- Các lần sau chỉ dùng `returnTo` an toàn, đúng role; nếu không thì vào Overview theo role.
- Admin luôn vào dashboard Admin.

`AuthenticatedLoginResult` chỉ tồn tại ngay sau login. `SessionUser`, session hydrate và refresh không giữ `isFirstLogin`.

## OpenAPI

- Snapshot: `openapi/openapi.json`.
- Generated theo toàn dự án: `auth.schema.d.ts`, `users.schema.d.ts`, `health.schema.d.ts`, `classes.schema.d.ts`.
- Generated schema giữ theo Backend domain; feature DTO alias theo use case.
- `npm run check:api` phát hiện drift nhưng không ghi file.

## Logging và Google GIS

- Hook ghi submit, validation field names, success/failure và navigation bằng operation ID.
- API client không ghi body/header.
- Password, OTP, token và authorization bị redacted; email được mask.
- Google dùng SDK chính thức `initialize()` và `renderButton()`.
- Docker FE tại `http://localhost:8081` phải nằm trong Authorized JavaScript origins; redirect URI không thay thế origin.

## Verification

Kết quả chung nằm tại [Frontend architecture refactor](./frontend-architecture-refactor.md): 22 Vitest files/140 tests, typecheck, lint, OpenAPI drift check, production build và Docker build đều PASS.

## Limitations

Google và email delivery thật chưa được gọi tới external provider trong verification tự động; SDK lifecycle và API contract có test.

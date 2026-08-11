# Refactor Auth và nền API Frontend

**Date:** 2026-08-12
**Status:** Done

## 1. Task Summary

Auth đã được chuyển sang kiến trúc `page → component → hook → service → types → API client`. Frontend chỉ sử dụng Backend thật, không còn Auth mock, mock Google chooser, mock inbox, callback mock hoặc `VITE_AUTH_MODE`.

Nguồn contract là Swagger live `http://localhost:8080/swagger/v1/swagger.json`; snapshot được lưu tại `openapi/openapi.json` để generate và kiểm tra drift ổn định.

## 2. Implementation Checklist

- [x] Page Auth chỉ lắp ghép feature component.
- [x] Hook quản lý state, mutation, điều hướng, validation event và lỗi theo use case.
- [x] Service gọi endpoint, chuẩn hóa request và kiểm tra response optional/nullable trước khi tạo model hoặc lưu token.
- [x] Tách `types/` thành DTO generated, domain model và Auth error.
- [x] Google Identity Services dùng SDK chính thức với `initialize()` và `renderButton()`.
- [x] Xóa Auth mock, mock routes, mock storage/types và mock-only tests.
- [x] Sinh OpenAPI types riêng cho Auth, Users và Health; xóa schema tổng.
- [x] Thêm logger development-only, operation ID và redaction dữ liệu nhạy cảm.
- [x] Cập nhật contract, generator, logger và API lifecycle tests.

## 3. Cấu trúc và luồng dữ liệu

```text
src/pages/public/*Page.tsx
  → src/features/auth/components/*
  → src/features/auth/hooks/use*.ts
  → src/features/auth/services/authService.ts
  → src/features/auth/types/
  → src/shared/services/apiClient.ts
  → Backend
```

```text
src/features/auth/
├── components/
│   ├── LoginForm.tsx
│   ├── RegisterForm.tsx
│   ├── CheckEmailFlow.tsx
│   ├── VerifyEmailFlow.tsx
│   ├── ForgotPasswordForm.tsx
│   ├── ResetPasswordForm.tsx
│   └── GoogleAuthButton.tsx
├── hooks/
│   ├── useLogin.ts
│   ├── useRegister.ts
│   ├── useEmailVerification.ts
│   ├── usePasswordRecovery.ts
│   └── useGoogleAuth.ts
├── services/
│   ├── authService.ts
│   ├── authStorage.ts
│   ├── authErrorMapper.ts
│   └── googleIdentityService.ts
└── types/
    ├── dto.ts
    ├── models.ts
    ├── errors.ts
    └── index.ts
```

`AuthProvider` phục hồi session qua `GET /api/users/me`. Axios gắn Bearer token, thực hiện một refresh rotation khi request bảo vệ trả `401`, rồi retry request. Refresh thất bại sẽ xóa token, phát sự kiện unauthorized và xóa React Query cache.

## 4. OpenAPI theo domain

`scripts/generate-api-by-domain.mjs` lọc operation theo tag, giữ đệ quy toàn bộ `$ref` cần thiết rồi chỉ sinh `components.schemas` và named DTO aliases. Mỗi generated file có header liệt kê operation nguồn; type `paths`/`operations` được để rỗng vì Axios client hiện gọi endpoint bằng string:

- `src/shared/api/generated/auth.schema.d.ts`: Auth request/response.
- `src/shared/api/generated/users.schema.d.ts`: session/profile DTO.
- `src/shared/api/generated/health.schema.d.ts`: health DTO.

Các lệnh:

```powershell
npm run generate:api        # Swagger live và cập nhật snapshot
npm run generate:api:local  # snapshot local
npm run check:api           # chỉ so sánh, không ghi file
```

Auth dùng alias generated trong `types/dto.ts`; domain command/result nằm trong `types/models.ts`. Profile service nhận Users DTO rồi map sang model UI. Health service nhận Health DTO rồi kiểm tra field bắt buộc. Schema tổng `src/shared/api/generated/schema.d.ts` đã bị xóa.

Snapshot `openapi/openapi.json` vẫn giữ nguyên contract đầy đủ và định dạng dễ diff; không minify hoặc chỉnh thủ công. `.gitattributes` đánh dấu snapshot và các schema là generated để GitHub tự thu gọn khi review. Sau tối ưu, Auth schema còn 135 dòng, Users schema 110 dòng và Health schema 29 dòng.

## 5. Endpoint và hành vi giữ nguyên

| Chức năng | Endpoint | Kết quả |
|---|---|---|
| Đăng ký | `POST /api/auth/register` | Lưu pending verification context, chuyển `/register/check-email` |
| Đăng nhập | `POST /api/auth/login` | Kiểm tra Auth DTO, lưu cặp token, chuyển dashboard/`returnTo` an toàn |
| Refresh | `POST /api/auth/refresh` | Kiểm tra token/date, lưu token rotation, retry request |
| Đăng xuất | `POST /api/auth/logout` | Revoke refresh token; luôn xóa session local |
| Gửi/xác minh email | `POST /api/auth/email-verification`, `POST /api/auth/verify-email` | Dùng cooldown/expiry từ BE; verify xong về login |
| Quên/reset mật khẩu | `POST /api/auth/forgot-password`, `POST /api/auth/reset-password` | Lưu pending email/expiry, reset bằng OTP |
| Google | `POST /api/auth/google` | GIS credential → BE; role chỉ gửi khi có lựa chọn |
| Session | `GET /api/users/me` | Map Users DTO sang `SessionUser` |

Các route mock `/auth/google/mock`, `/auth/callback`, `/auth/email/mock` đã bị xóa. Notifications và Classes vẫn dùng mock vì nằm ngoài phạm vi Auth.

## 6. Logging và bảo vệ dữ liệu

`src/shared/services/logger.ts` chỉ bật khi `DEV=true` và mode không phải `test`. Event có `scope`, `event`, `timestamp`, `operationId` và metadata an toàn.

- Axios chỉ log method, path đã bỏ query, status và duration; không log body/header.
- Password, OTP, authorization, access/refresh token, Google ID token và verification token bị redacted.
- Email được mask; full name bị loại khỏi metadata.
- Error log chỉ giữ tên/code/status, không giữ error message có khả năng chứa secret.
- Auth hooks log submit, tên field validation lỗi, success/failure và navigation.
- Google log đủ mốc SDK load, initialize, render button, credential và Backend login.

## 7. Files thay đổi chính

### Created

- `scripts/generate-api-by-domain.mjs`
- `src/features/auth/components/{CheckEmailFlow,ForgotPasswordForm,ResetPasswordForm,VerifyEmailFlow}.tsx`
- `src/features/auth/hooks/{useLogin,useRegister,useEmailVerification,usePasswordRecovery,useGoogleAuth}.ts`
- `src/features/auth/services/{authService,authStorage,authErrorMapper,googleIdentityService}.ts`
- `src/features/auth/services/{authMappers,authSessionService,authRegistrationService,authPasswordService}.ts`
- `src/features/auth/types/{dto,models,errors,index}.ts`
- `src/features/profile/dto.ts`
- `src/shared/api/generated/{auth,users,health}.schema.d.ts`
- `src/shared/services/logger.ts`
- `tests/shared/{logger,apiClientLogging,apiGenerator}.test.ts`

### Modified

- Auth forms, AuthProvider, public Auth pages và router.
- `src/shared/services/apiClient.ts`, profile service và health mapping.
- OpenAPI snapshot, package scripts, Docker/Compose/env declarations.
- Auth contract/UI tests và tài liệu dự án.

### Deleted

- `src/features/auth/services/authApi.ts`, `src/features/auth/types.ts`.
- Auth callback/mock Google/mock inbox pages và mock-only tests.
- `src/shared/api/generated/schema.d.ts`.

## 8. Verification Results

| Command | Result |
|---|---|
| `npm run typecheck` | PASS |
| `npm run test:typecheck` | PASS |
| `npm test -- --reporter=dot` | PASS — 17 files, 114 tests |
| `npm run lint` | PASS — 0 errors; 4 Fast Refresh warnings có sẵn |
| `npm run check:api` | PASS |
| `npm run build` | PASS |
| `docker build --tag tuteclass-fe-auth-refactor:verify .` | PASS |

Build vẫn báo warning asset `/solution_background_2.png` resolve lúc runtime và chunk UI lớn hơn 500 kB; không làm build thất bại. Docker `npm ci` báo 3 high-severity dependency advisories; việc nâng dependency nằm ngoài refactor này.

## 9. Limitations

- Chưa thực hiện thao tác Google/email end-to-end bằng tài khoản và mailbox thật trong lượt verification tự động; contract/API mapping và GIS render đã có test.
- OAuth Web Client vẫn phải cấu hình đúng `http://localhost:8081` trong Authorized JavaScript origins. Redirect URI không thay thế cho JavaScript origin của GIS button.

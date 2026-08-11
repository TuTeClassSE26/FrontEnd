# Ma trận luồng dữ liệu FE ↔ BE

## Quy tắc đọc

```text
Route → Page → Component → Hook → Service → Endpoint registry → apiClient → Backend
Backend JSON → Generated DTO → Service mapper → Domain model → Hook state → Component
```

## Auth

| Route/use case | Hook | Service | Endpoint | Request DTO | Response DTO/model |
|---|---|---|---|---|---|
| `/login` | `useLogin` | `authLoginService.login` | `AUTH_ENDPOINTS.login` | `login.dto.ts` | `LoginResponseDto` → `SessionUser` |
| `/register` | `useRegister` | `authRegistrationService.register` | `AUTH_ENDPOINTS.register` | `registration.dto.ts` | `RegisterResponseDto` → `RegisterResult` |
| `/register/check-email` | `useCheckEmail` | `authEmailVerificationService.resendVerificationEmail` | `AUTH_ENDPOINTS.requestEmailVerification` | `email-verification.dto.ts` | `EmailVerificationResponseDto` → resend result |
| `/verify-email` | `useVerifyEmail` | `authEmailVerificationService.verifyEmail` | `AUTH_ENDPOINTS.verifyEmail` | `email-verification.dto.ts` | `204` → verified result |
| `/forgot-password` | `useForgotPassword` | `authPasswordService.requestPasswordReset` | `AUTH_ENDPOINTS.forgotPassword` | `password-recovery.dto.ts` | `ForgotPasswordResponseDto` → reset context |
| `/reset-password` | `useResetPassword` | `authPasswordService.resetPasswordWithOtp` | `AUTH_ENDPOINTS.resetPassword` | `password-recovery.dto.ts` | `204` → reset result |
| Google button | `useGoogleAuth` | `googleIdentityService` + `authGoogleService` | `AUTH_ENDPOINTS.google` | `google-auth.dto.ts` | `GoogleLoginResponseDto` → `SessionUser` |
| App initialization/logout | `AuthProvider` | `authSessionService` | `USER_ENDPOINTS.me`, `AUTH_ENDPOINTS.logout` | `session.dto.ts` | `UserProfileDto` → `SessionUser` |

Refresh `401` là ngoại lệ hạ tầng: Axios interceptor gọi `AUTH_ENDPOINTS.refresh`, kiểm tra `AuthResponseDto`, lưu token rotation rồi retry request một lần.

## Users/Profile

| UI | Hook | Service | Endpoint | DTO file | Kết quả UI |
|---|---|---|---|---|---|
| Hồ sơ | `useProfile`, `useUpdateProfile` | `profileDetailsService` | `USER_ENDPOINTS.me` | `profile-details.dto.ts` | `UserProfile` |
| Ngân hàng Teacher | `useUpdateTeacherBank` | `teacherBankService` | `USER_ENDPOINTS.bank` | `teacher-bank.dto.ts` | `UserProfile` |
| Avatar | `useUploadAvatar` | `avatarService` | `USER_ENDPOINTS.avatar` | `avatar.dto.ts` | `UploadAvatarResult` |
| Đổi mật khẩu | `useChangePassword` | `changePasswordService` | `USER_ENDPOINTS.changePassword` | `change-password.dto.ts` | `void` |
| Active sessions | `useSessions`, revoke hooks | `sessionsService` | `USER_ENDPOINTS.sessions/*` | `sessions.dto.ts` | `UserSession[]` / `void` |

## Health

| Route | Component | Hook | Service | Endpoint | DTO/model |
|---|---|---|---|---|---|
| `/health` | `HealthStatus` | `useApiHealth` | `healthService` | `HEALTH_ENDPOINTS.ping` | `PingResponseDto` → `ApiHealth` |

## Chức năng chưa có OpenAPI

| Feature | Nguồn dữ liệu | Quy tắc |
|---|---|---|
| Classes | `classesApi` mock và session storage nội bộ | Không đoán endpoint/DTO Backend; UI command nằm trong `types/models.ts` |
| Notifications | Mock adapter mặc định; API adapter provisional | Endpoint nằm trong `NOTIFICATION_ENDPOINTS`; không gọi model viết tay là generated DTO |

## Xử lý lỗi và log

- `apiClient`: method, path, status, duration; không body/header.
- Service: chuyển `ProblemDetails` thành error của feature.
- Hook: log operation ID, submit, validation field names, success/failure và navigation.
- Component: chỉ render trạng thái và chuyển sự kiện.

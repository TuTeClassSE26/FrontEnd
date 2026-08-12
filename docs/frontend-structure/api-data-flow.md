# Ma trận luồng dữ liệu FE ↔ BE

## Quy tắc đọc

```text
Route → Page → Hook → Feature Component
                 └→ Service → Endpoint registry → apiClient → Backend

Backend JSON → Generated DTO → Service mapper → Domain model → Hook state/controller → Component
```

Page gọi Hook và truyền controller vào Component. Component không gọi Hook/Service. DTO trong bảng là alias theo use case từ generated schema.

## Authentication

| Route/use case | Page | Aggregate/use-case Hook | Component | Service | Endpoint | DTO/model |
|---|---|---|---|---|---|---|
| `/login` | `LoginPage` | `useLogin`, `useGoogleAuth` | `LoginForm`, `GoogleAuthButton` | `authLoginService`, `authGoogleService`, `googleIdentityService` | `AUTH_ENDPOINTS.login/google` | `login.dto.ts`, `google-auth.dto.ts` → `SessionUser` |
| `/register` | `RegisterPage` | `useRegister`, `useGoogleAuth` | `RegisterForm`, `GoogleAuthButton` | `authRegistrationService`, Google services | `AUTH_ENDPOINTS.register/google` | `registration.dto.ts`, `google-auth.dto.ts` → `RegisterResult`/`SessionUser` |
| `/register/check-email` | `CheckEmailPage` | `useCheckEmail` | `CheckEmailFlow` | `authEmailVerificationService` | `AUTH_ENDPOINTS.requestEmailVerification` | `email-verification.dto.ts` → resend result |
| `/verify-email` | `VerifyEmailPage` | `useVerifyEmail` | `VerifyEmailFlow` | `authEmailVerificationService` | `AUTH_ENDPOINTS.verifyEmail` | `email-verification.dto.ts` → verified result |
| `/forgot-password` | `ForgotPasswordPage` | `useForgotPassword` | `ForgotPasswordForm` | `authPasswordService` | `AUTH_ENDPOINTS.forgotPassword` | `password-recovery.dto.ts` → reset context |
| `/reset-password` | `ResetPasswordPage` | `useResetPassword` | `ResetPasswordForm` | `authPasswordService` | `AUTH_ENDPOINTS.resetPassword` | `password-recovery.dto.ts` → reset result |
| App bootstrap/logout | `AuthContext` | context controller | `SessionControls` | `authSessionService` | `USER_ENDPOINTS.me`, `AUTH_ENDPOINTS.logout` | `session.dto.ts` → `SessionUser` |

Refresh `401` là ngoại lệ hạ tầng: interceptor trong `apiClient` gọi `AUTH_ENDPOINTS.refresh`, kiểm tra `AuthResponseDto`, lưu token rotation rồi retry request đúng một lần.

## Users/Profile

| Route | Page | Aggregate Hook | Component | Use-case Hook → Service | Endpoint/DTO | Model |
|---|---|---|---|---|---|---|
| `/:role/profile` | `ProfilePage` | `useProfileFlow` | `ProfileScreen`, profile sections | `useProfile/useUpdateProfile` → `profileDetailsService` | `USER_ENDPOINTS.me`, `profile-details.dto.ts` | `UserProfile` |
| `/:role/profile` | `ProfilePage` | `useProfileFlow` | teacher bank section | `useUpdateTeacherBank` → `teacherBankService` | `USER_ENDPOINTS.bank`, `teacher-bank.dto.ts` | `UserProfile` |
| `/:role/profile` | `ProfilePage` | `useProfileFlow` | avatar modal | `useUploadAvatar` → `avatarService` | `USER_ENDPOINTS.avatar`, `avatar.dto.ts` | `UploadAvatarResult` |
| `/:role/profile?tab=password` | `ProfilePage` | `useProfileFlow` | password section | `useChangePassword` → `changePasswordService` | `USER_ENDPOINTS.changePassword`, `change-password.dto.ts` | `void` |
| `/:role/profile?tab=sessions` | `ProfilePage` | `useProfileFlow` | `ActiveSessionsPanel` | `useSessions/revoke hooks` → `sessionsService` | `USER_ENDPOINTS.sessions/*`, `sessions.dto.ts` | `UserSession[]`/`void` |

## Health

| Route | Page | Hook | Component | Service | Endpoint | DTO/model |
|---|---|---|---|---|---|---|
| `/health` | `HealthPage` | `useApiHealth` | `HealthStatus` | `healthService` | `HEALTH_ENDPOINTS.ping` | `ping.dto.ts` → `ApiHealth` |

## Feature mock/provisional hoặc không cần API

| Route/feature | Page → Hook → Component | Nguồn dữ liệu | Quy tắc |
|---|---|---|---|
| `/teacher/classes/new` | `CreateClassPage → useCreateClassFlow → CreateClassScreen` | `classesApi` mock + session storage | Không đoán endpoint/DTO Backend; command/model trong `types/models.ts` |
| Notifications | role page/layout → notification flow hook → center/bell | Mock mặc định; API adapter provisional | Endpoint chỉ ở `NOTIFICATION_ENDPOINTS`; model không được gọi là generated DTO |
| Landing | `LandingPage → useLandingFlow → LandingScreen` | State/DOM interaction nội bộ | Không tạo service vì không có request |
| Learning Progress, Teaching, Tuition | role page/layout → UI component | UI hiện có | Không tạo hook/service rỗng nếu chưa có nghiệp vụ tương ứng |

## Xử lý lỗi và log

- `apiClient`: method, path không query, status và duration; không body/header.
- Service: kiểm tra DTO và chuyển `ProblemDetails` thành error của feature.
- Hook: operation ID, action, validation field names, success/failure và navigation.
- Component: chỉ render controller state và phát callback.
- Auth email/full-name/register validation và pending storage nằm trong `features/auth/utils`; password policy dùng chung Auth/Profile nằm trong `src/utils/passwordValidation.ts`.

# Ma trận luồng dữ liệu FE ↔ BE

## Quy tắc đọc

```text
Route → Page → Hook → Feature Component
                 └→ Service → Endpoint registry → apiClient → Backend

Backend JSON → Generated DTO → optional guard/mapper → DTO hoặc domain model → Hook state/controller → Component
```

Page gọi Hook và truyền controller vào Component. Component không gọi Hook/Service. DTO trong bảng là alias theo use case từ generated schema.

Ngoài Auth, service import trực tiếp `types/<use-case>.types.ts`, nơi DTO generated alias và type FE của chức năng được đặt cùng nhau. DTO giống nhu cầu FE được dùng trực tiếp; mapper chỉ tồn tại khi có chuyển đổi hoặc runtime guard. Auth là ngoại lệ và tiếp tục dùng `types/dto`, `types/models`, `types/controllers` và `types/sdk` do token/session/Google Identity.

## Authentication

`AuthResponseDto.user.isFirstLogin` là cờ do Backend sở hữu, chỉ dùng ngay sau `login` hoặc `google`. Auth mapper runtime-validate cờ này và trả `AuthenticatedLoginResult`: Teacher/Student lần đầu vào Profile; các lần sau dùng `returnTo` hợp lệ cùng role hoặc Overview. Cờ không được lưu trong `SessionUser` hay browser storage.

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
| `/:role/profile` | `ProfilePage` | `useProfileFlow` | `ProfileScreen`, profile sections | `useProfile/useUpdateProfile` → `profileDetailsService` | `USER_ENDPOINTS.me`, `profile.types.ts` | `UserProfile` |
| `/:role/profile` | `ProfilePage` | `useProfileFlow` | teacher bank section | `useUpdateTeacherBank` → `teacherBankService` | `USER_ENDPOINTS.bank`, `bank.types.ts` | `UserProfile` |
| `/:role/profile` | `ProfilePage` | `useProfileFlow` | avatar modal | `useUploadAvatar` → `avatarService` | `USER_ENDPOINTS.avatar`, `avatar.types.ts` | `UploadAvatarResult` |
| `/:role/profile?tab=password` | `ProfilePage` | `useProfileFlow` | password section | `useChangePassword` → `changePasswordService` | `USER_ENDPOINTS.changePassword`, `password.types.ts` | `void` |
| `/:role/profile?tab=sessions` | `ProfilePage` | `useProfileFlow` | `ActiveSessionsPanel` | `useSessions/revoke hooks` → `sessionsService` | `USER_ENDPOINTS.sessions/*`, `sessions.types.ts` | `UserSession[]`/`void` |

## Health

| Route | Page | Hook | Component | Service | Endpoint | DTO/model |
|---|---|---|---|---|---|---|
| `/health` | `HealthPage` | `useApiHealth` | `HealthStatus` | `healthService` | `HEALTH_ENDPOINTS.ping` | `health.types.ts` → `ApiHealth` |

## Classes

| Route/use case | Page | Aggregate/use-case Hook | Component | Service | Endpoint | DTO/model |
|---|---|---|---|---|---|---|
| Tải form `/teacher/classes/new` | `CreateClassPage` | `useCreateClassFlow` → `useCreateClassOptions` | `CreateClassScreen`, `CreateClassForm` | `createClassService.getOptions` | `CLASS_ENDPOINTS.createOptions` | `CreateClassOptionsDto` → runtime-checked `CreateClassOptions` |
| Chọn ảnh | `CreateClassPage` | `useCreateClassFlow` → `useUploadClassImage` | `CreateClassForm`, `ClassPreviewCard` | `createClassService.uploadImage` | `CLASS_ENDPOINTS.images` | multipart `file` → `UploadClassImageResponse` → URL |
| Submit bước 2 | `CreateClassPage` | `useCreateClassFlow` → `useCreateClass` | `CreateClassScreen` | `createClassService.create` | `CLASS_ENDPOINTS.create` | `CreateClassRequest` → runtime-checked `CreateClassResultDto` |
| Chọn/lọc lớp Teacher ở Overview | `TeacherOverviewPage` | `useTeacherOverviewFlow` → `useTeacherClasses` | `TeacherClassSelector` | `teacherClassesService.getMine` | `CLASS_ENDPOINTS.mine` | `TeacherClassMineDto[]` → runtime-checked `TeacherOwnedClass[]`, gồm `studentCount`, `status`; cycle `All → Active → Completed`, chỉ hai trạng thái sau gửi query `status` |
| Teacher Student List `/teacher/students?classId=<uuid>` | `TeacherStudentsPage` | `useTeacherStudentList` | `TeacherStudentListScreen` | `teacherStudentListService.getStudents` | `CLASS_ENDPOINTS.classStudents(classId)` | `ClassStudentsListDto` → runtime-checked `TeacherStudentListData` |
| Teacher Approval Requests `/teacher/classes/:classId/approval-requests` | `TeacherClassApprovalRequestsPage` | `useJoinRequestsFlow` → `useJoinRequestsQuery`/approve/reject mutations | `ClassApprovalRequestsScreen` | `joinRequestsService.getJoinRequests/approveJoinRequest/rejectJoinRequest` | `CLASS_ENDPOINTS.joinRequests/approveJoinRequest/rejectJoinRequest` | `ClassJoinRequestsDto` → runtime-checked `JoinRequestsListData`; query hỗ trợ `q`, `status`, `sortBy=requestedAt`, `sortDirection`, `page`, `pageSize` |
| Student overview `/student/overview` | `StudentOverviewPage` | `useStudentOverviewFlow` | `StudentOverviewScreen`, `JoinClassModal` | `studentOverviewService.getStudentOverview/joinClassByCodeOrLink` | `CLASS_ENDPOINTS.studentOverview`, `CLASS_ENDPOINTS.join` | `StudentOverviewResponseDto`, `JoinClassResponse` |
| Student Todo `/student/overview?classId=<uuid>` | `StudentOverviewPage` | `useStudentOverviewFlow` → `useStudentClassTodos` | `StudyPlanPanel` | `studentTodoService` | `CLASS_ENDPOINTS.todos/todo(classId, todoId)` | Generated `ClassTodoDto`, create/update DTO → runtime-checked `StudentClassTodo`; Todo chỉ của current Student trong lớp URL |
| Join link `/join-class?token=...` | `JoinClassPage` | `useJoinClassLink` | route status UI | `studentOverviewService.joinClassByCodeOrLink` | `CLASS_ENDPOINTS.join` | `JoinClassResponse` |

`create-options` là nguồn duy nhất cho Subject và Grade. FE gửi `Grade12` nhưng giữ đúng response `"12"` trong model kết quả; label số được hiển thị thành “Lớp 12”. Draft lưu trong `sessionStorage` nhưng không lưu `File`; URL đã upload được giữ để retry không upload lại.

`GET /api/classes/mine` luôn lấy Teacher hiện tại từ JWT: FE không gửi `teacherId`. Khi URL Overview hoặc Student List chưa có `classId`, hook thay URL bằng lớp đầu tiên Backend trả về (`replace`). Nếu `classId` không nằm trong danh sách `/mine`, FE hiển thị “Lớp đã chọn không khả dụng” và tuyệt đối không gọi endpoint danh sách học viên.

## Feature mock/provisional hoặc không cần API

| Route/feature | Page → Hook → Component | Nguồn dữ liệu | Quy tắc |
|---|---|---|---|
| Notifications | role page/layout → notification flow hook → center/bell | Mock mặc định; API adapter provisional | Model/filter/controller nằm trong `notification.types.ts`; không được gọi là generated DTO |
| Landing | `LandingPage → useLandingFlow → LandingScreen` | State/DOM interaction nội bộ | Type dùng chung nằm trong `landing.types.ts`; không tạo service vì không có request |
| Learning Progress, Teaching, Tuition | role page/layout → UI component | UI hiện có | Không tạo hook/service rỗng nếu chưa có nghiệp vụ tương ứng |

## Xử lý lỗi và log

- `apiClient`: method, path không query, status và duration; không body/header.
- Service: kiểm tra DTO và chuyển `ProblemDetails` thành error của feature.
- Hook: operation ID, action, validation field names, success/failure và navigation.
- Component: chỉ render controller state và phát callback.
- Auth email/full-name/register validation và pending storage nằm trong `features/auth/utils`; password policy dùng chung Auth/Profile nằm trong `src/utils/passwordValidation.ts`.

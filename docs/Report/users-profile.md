# Users Profile API Integration

**Date:** 2026-08-12
**Status:** Done

## Kiến trúc

```text
ProfilePage → useProfileFlow → ProfileScreen/Profile sections
                         └──→ use-case hook → use-case service
                                              → types/<use-case>.types.ts
                                              → USER_ENDPOINTS → apiClient → Backend
```

`ProfilePage` gọi `useProfileFlow` và truyền controller vào `ProfileScreen`. UI được chia semantic component cho profile details, teacher bank, password, avatar và active sessions; component không import hook/service.

| Use case | Hook | Service | DTO |
|---|---|---|---|
| Xem/sửa hồ sơ | `useProfile`, `useUpdateProfile` | `profileDetailsService` | `profile.types.ts` |
| Ngân hàng Teacher | `useUpdateTeacherBank` | `teacherBankService` | `bank.types.ts` |
| Avatar | `useUploadAvatar` | `avatarService` | `avatar.types.ts` |
| Đổi mật khẩu | `useChangePassword` | `changePasswordService` | `password.types.ts` |
| Sessions | `useSessions`, revoke hooks | `sessionsService` | `sessions.types.ts` |

Profile alias DTO generated và type FE theo từng chức năng trong cùng file phẳng. Mapper hiện tại vẫn được giữ vì OpenAPI chưa biểu diễn đúng toàn bộ `required/nullable` và Profile cần chuẩn hóa response; không có type barrel.

Compatibility barrel `profileService.ts` và hook aggregate cũ `useProfile.ts` đã được xóa. Hook query `useProfile` hiện nằm trong `useProfileDetails.ts`; aggregate UI flow là `useProfileFlow`.

## Endpoint và mapping

| Method | Endpoint constant | Hành vi |
|---|---|---|
| GET/PUT | `USER_ENDPOINTS.me` | Map `UserProfileDto` sang `UserProfile`; ngày sinh gửi UTC date-time |
| PUT | `USER_ENDPOINTS.bank` | Cập nhật một bộ ngân hàng Teacher |
| POST | `USER_ENDPOINTS.avatar` | Multipart `file`, kiểm tra type/5MB, chuẩn hóa URL tương đối |
| POST | `USER_ENDPOINTS.changePassword` | Gửi refresh token hiện tại để giữ session hiện tại |
| GET | `USER_ENDPOINTS.sessions` | Gửi `X-Refresh-Token`, map `UserSessionDto[]` |
| DELETE | `USER_ENDPOINTS.revokeSession(id)` | Encode session ID và revoke một session |
| POST | `USER_ENDPOINTS.revokeOtherSessions` | Revoke các session khác |

Service kiểm tra các field bắt buộc/nullable trước khi trả model. Backend `ProblemDetails` được map thành `ProfileApiError`.

## Logging

Profile mutation ghi operation ID, action, field names và success/failure. Password, refresh token, full name và PII không được ghi.

Đổi mật khẩu dùng policy chung tại `src/utils/passwordValidation.ts`; Profile không phụ thuộc vào private utility của Auth.

## Verification

Contract tests giữ payload, mapping, avatar URL, UTC date, session headers và revoke behavior. ProfileScreen có integration test qua AuthProvider/React Query/MSW. Kết quả chung: [Frontend architecture refactor](./frontend-architecture-refactor.md).

## Limitations

- Avatar public URL phụ thuộc cấu hình host Backend khi deploy sau proxy.
- Tài khoản Google không có local password nên UI không hiển thị form đổi mật khẩu.

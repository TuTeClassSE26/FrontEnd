# Users Profile API Integration

**Developer:** Frontend Team  
**Date:** 2026-08-11  
**Status:** Done (API mode + JWT Bearer)

---

## 1. Task Summary

Hoàn thiện màn **Users Profile** theo contract `/api/users/me*` và checklist task.md: xem/sửa hồ sơ, form ngân hàng riêng (Teacher), avatar, đổi mật khẩu, quản lý phiên đăng nhập. FE chạy với `VITE_AUTH_MODE=api`, gắn `Authorization: Bearer` từ token đã lưu sau login.

---

## 2. Đã Thực Hiện (Implementation Checklist)

| # | Hạng mục | Trạng thái | Mô tả |
|---|---|---|---|
| 1 | Profile view | **Done** | `GET /api/users/me` qua React Query; loading/error thật; empty → “Chưa cập nhật” |
| 2 | Edit profile | **Done** | `PUT /api/users/me` — Teacher: fullName+phone; Student: + DOB/school/parent |
| 3 | Edit bank (Teacher) | **Done** | Form riêng `PUT /api/users/me/bank` — một bộ STK, không multi-bank giả |
| 4 | Avatar | **Done** | `POST /api/users/me/avatar` field `file`; validate 5MB; lỗi hiện error (không Demo) |
| 5 | Change password | **Done** | `POST .../change-password` + `currentRefreshToken`; validate giống tạo MK; revoke others, **giữ** phiên hiện tại; ẩn form nếu `provider !== local` |
| 6 | Active sessions | **Done** | GET + `X-Refresh-Token`; DELETE một phiên; POST revoke-others với `currentRefreshToken` |
| 7 | JWT bridge | **Done** | Dùng auth đã merge: Bearer interceptor + refresh; không cookie |

---

## 3. Cấu Trúc Module

```text
src/features/profile/
├── components/
│   └── ActiveSessionsPanel.tsx
├── hooks/
│   └── useProfile.ts
├── services/
│   └── profileService.ts
└── types.ts
```

---

## 4. Danh Sách Files Thay Đổi

### Created
- `src/features/profile/components/ActiveSessionsPanel.tsx`
- `tests/features/profile/profileService.test.ts` (bổ sung sessions)

### Modified
- `src/features/profile/types.ts`
- `src/features/profile/services/profileService.ts`
- `src/features/profile/hooks/useProfile.ts`
- `src/pages/shared/ProfilePage.tsx`
- `src/features/auth/components/SessionControls.tsx`
- `src/shared/styles/main.css`
- `docs/Report/users-profile.md`

---

## 5. Kiến Trúc & Luồng Dữ Liệu

```text
ProfilePage / ActiveSessionsPanel
  -> useProfile / useUpdateProfile / useUpdateTeacherBank / useSessions / ...
  -> profileService (Axios apiClient + Bearer)
  -> Backend /api/users/me*
```

Sessions:

- List: header `X-Refresh-Token` lấy từ `readAuthTokens().refreshToken`
- Revoke others: body `{ currentRefreshToken }`

---

## 6. API Endpoints

| Method | Endpoint | FE |
|---|---|---|
| GET | `/api/users/me` | `getProfile` |
| PUT | `/api/users/me` | `updateProfile` |
| PUT | `/api/users/me/bank` | `updateTeacherBank` |
| POST | `/api/users/me/avatar` | `uploadAvatar` |
| POST | `/api/users/me/change-password` | `changePassword` |
| GET | `/api/users/me/sessions` | `getSessions` |
| DELETE | `/api/users/me/sessions/{id}` | `revokeSession` |
| POST | `/api/users/me/sessions/revoke-others` | `revokeOtherSessions` |

### Env

| Biến | Giá trị |
|---|---|
| `VITE_AUTH_MODE` | `api` |
| `VITE_API_BASE_URL` | `http://localhost:8080` (Docker) hoặc `http://localhost:5261` (`dotnet run`) |
| FE origin | `http://localhost:3000` (khớp `AuthLinks:FrontendBaseUrl`) |

---

## 7. Verification Results

- **Typecheck:** PASS (`npm run typecheck`)
- **Tests:** PASS (`104` tests, including profile sessions contract)
- **Build:** PASS (`npm run build`)

---

## 8. Limitations & Blockers

- Avatar URL phụ thuộc host API / `LocalFileStorage:PublicBaseUrl` nếu deploy sau proxy.
- Tài khoản Google không đổi mật khẩu local (BE 400) — FE ẩn form.
- Forgot-password OTP path FE có thể lệch BE token-link; ngoài phạm vi Users Profile.

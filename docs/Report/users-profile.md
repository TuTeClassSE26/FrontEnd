# Users Profile API Integration & Navigation Refinement

**Developer:** Vy 
**Date:** 2026-08-09  
**Status:** Done  

---

## 1. Task Summary

Tích hợp hệ thống **Users Profile API** (`/api/users`) chính thức vào Frontend dự án TuteClass, kết hợp tái cấu trúc menu Header post-login và đồng bộ giao diện người dùng theo đúng Feature-Driven Architecture và React Query conventions.

---

## 2. Đã Thực Hiện (Implementation Checklist)

| # | Hạng mục | Trạng thái | Mô tả |
|---|---|---|---|
| 1 | Relocate Sticker Assets | **Done** | Chuyển toàn bộ ảnh sticker từ `public/assets/lam/sticker` sang `public/assets/sticker` và cập nhật lại đường dẫn ảnh trong mã nguồn. |
| 2 | Cleanup Pages & Router | **Done** | Xóa các trang placeholder thừa (Overview, Schedule, Assignments, Materials, Discussion) ở cả Student & Teacher và dọn dẹp `router.tsx`. |
| 3 | Update Navigation Header | **Done** | Cập nhật 5 mục menu trên Header (`StudentLayout`, `TeacherLayout`) thành: Tổng quan, Lịch học, Bài tập, Tài liệu, Trao đổi và trỏ trực tiếp về trang Hồ sơ cá nhân (`/student/profile`, `/teacher/profile`). |
| 4 | Public Header Refinement | **Done** | Loại bỏ 2 liên kết "Học sinh" và "Giáo viên" thừa trên Public Header ([PublicHeader.tsx](file:///e:/Capstone/Project/FrontEnd/src/shared/components/navigation/PublicHeader.tsx)), thay bằng nút "Đăng nhập" và "Bắt đầu miễn phí". |
| 5 | Student Shell Sync | **Done** | Đồng bộ màu nền trang Hồ sơ học sinh (`.role-shell--student`) sử dụng màu nền chuẩn `var(--tc-color-paper)` như của Giáo viên trong `main.css`. |
| 6 | Profile Types Definition | **Done** | Định nghĩa DTO interfaces tại [src/features/profile/types.ts](file:///e:/Capstone/Project/FrontEnd/src/features/profile/types.ts) cho API contract (`UserProfile`, `TeacherBank`, `StudentProfile`, `UpdateProfileRequest`, `UploadAvatarResponse`, `ChangePasswordRequest`). |
| 7 | Profile Service Integration | **Done** | Cập nhật [src/features/profile/services/profileService.ts](file:///e:/Capstone/Project/FrontEnd/src/features/profile/services/profileService.ts) kết nối các endpoint REST API `/api/users/me` (`GET`, `PUT`, `POST avatar`, `POST change-password`). |
| 8 | React Query Profile Hooks | **Done** | Xây dựng custom hooks tại [src/features/profile/hooks/useProfile.ts](file:///e:/Capstone/Project/FrontEnd/src/features/profile/hooks/useProfile.ts) (`useProfile`, `useUpdateProfile`, `useUploadAvatar`, `useChangePassword`) tích hợp tự động invalidate cache `['profile']`. |
| 9 | Profile UI Integration | **Done** | Tích hợp API vào [src/pages/shared/ProfilePage.tsx](file:///e:/Capstone/Project/FrontEnd/src/pages/shared/ProfilePage.tsx): Render dữ liệu theo Role (`teacherBank` cho Giáo viên, `studentProfile` cho Học sinh), hiển thị nhãn `emailVerified`, khóa sửa Email, validate avatar 5MB và tự động `logout()` + chuyển hướng sang `/login` sau khi đổi mật khẩu thành công (HTTP 204). |
| 10 | Typecheck & Build Verification | **Done** | Kiểm tra TypeScript (`npm run typecheck`) đạt 0 lỗi, đóng gói Production (`npm run build`) thành công 100%. |

---

## 3. Cấu Trúc Module

```text
src/features/profile/
├── components/
├── hooks/
│   └── useProfile.ts       # Custom React Query hooks (useProfile, useUpdateProfile, useUploadAvatar, useChangePassword)
├── services/
│   └── profileService.ts   # Axios API client functions cho /api/users/me
└── types.ts                # TypeScript DTOs matching Backend OpenAPI contract
```

---

## 4. Danh Sách Files Thay Đổi

### Created
- [docs/Report/README.md](file:///e:/Capstone/Project/FrontEnd/docs/Report/README.md)
- [docs/Report/users-profile.md](file:///e:/Capstone/Project/FrontEnd/docs/Report/users-profile.md)
- [src/features/profile/types.ts](file:///e:/Capstone/Project/FrontEnd/src/features/profile/types.ts)
- [src/features/profile/hooks/useProfile.ts](file:///e:/Capstone/Project/FrontEnd/src/features/profile/hooks/useProfile.ts)
- `public/assets/sticker/` (`img1.png`, `img2.png`, `img3.png`, `img9.png`)

### Modified
- [src/app/router.tsx](file:///e:/Capstone/Project/FrontEnd/src/app/router.tsx)
- [src/app/guards/RouteGuards.tsx](file:///e:/Capstone/Project/FrontEnd/src/app/guards/RouteGuards.tsx)
- [src/app/layouts/StudentLayout.tsx](file:///e:/Capstone/Project/FrontEnd/src/app/layouts/StudentLayout.tsx)
- [src/app/layouts/TeacherLayout.tsx](file:///e:/Capstone/Project/FrontEnd/src/app/layouts/TeacherLayout.tsx)
- [src/shared/components/navigation/PublicHeader.tsx](file:///e:/Capstone/Project/FrontEnd/src/shared/components/navigation/PublicHeader.tsx)
- [src/shared/styles/main.css](file:///e:/Capstone/Project/FrontEnd/src/shared/styles/main.css)
- [src/features/profile/services/profileService.ts](file:///e:/Capstone/Project/FrontEnd/src/features/profile/services/profileService.ts)
- [src/pages/shared/ProfilePage.tsx](file:///e:/Capstone/Project/FrontEnd/src/pages/shared/ProfilePage.tsx)
- [src/pages/public/LandingPage.tsx](file:///e:/Capstone/Project/FrontEnd/src/pages/public/LandingPage.tsx)
- [src/pages/public/LoginPage.tsx](file:///e:/Capstone/Project/FrontEnd/src/pages/public/LoginPage.tsx)
- [src/pages/public/RegisterPage.tsx](file:///e:/Capstone/Project/FrontEnd/src/pages/public/RegisterPage.tsx)
- [src/pages/public/ForgotPasswordPage.tsx](file:///e:/Capstone/Project/FrontEnd/src/pages/public/ForgotPasswordPage.tsx)

### Deleted
- `src/pages/student/StudentOverviewPage.tsx`
- `src/pages/student/StudentSchedulePage.tsx`
- `src/pages/student/StudentAssignmentsPage.tsx`
- `src/pages/student/StudentResourcesPage.tsx`
- `src/pages/student/StudentDiscussionPage.tsx`
- `src/pages/teacher/TeacherOverviewPage.tsx`
- `src/pages/teacher/TeacherCalendarPage.tsx`
- `src/pages/teacher/TeacherHomeworkPage.tsx`
- `src/pages/teacher/TeacherHomeworkCreatePage.tsx`
- `src/pages/teacher/TeacherHomeworkGradePage.tsx`
- `src/pages/teacher/TeacherMaterialsPage.tsx`
- `src/pages/teacher/TeacherMessagesPage.tsx`

---

## 5. Kiến Trúc & Luồng Dữ Liệu (Architecture & Data Flow)

Dữ liệu di chuyển theo quy chuẩn 5 lớp của dự án:

```text
Page Component (ProfilePage.tsx)
  │
  ├── Feature Child Component / Sub-views
  │
  ├── Custom React Query Hooks (useProfile, useUpdateProfile, useUploadAvatar, useChangePassword)
  │     │
  │     └── Profile Service (profileService.ts)
  │           │
  │           └── Axios Client Instance (apiClient.ts)
  │                 │
  │                 └── Backend REST API Endpoint (/api/users/me)
```

---

## 6. Chi Tiết API Integration & Business Logic

### Endpoints Implemented

| Method | Endpoint | FE Service | Hook | Status |
|---|---|---|---|---|
| **GET** | `/api/users/me` | `profileService.getProfile()` | `useProfile()` | **Done** |
| **PUT** | `/api/users/me` | `profileService.updateProfile()` | `useUpdateProfile()` | **Done** |
| **POST** | `/api/users/me/avatar` | `profileService.uploadAvatar()` | `useUploadAvatar()` | **Done** |
| **POST** | `/api/users/me/change-password` | `profileService.changePassword()` | `useChangePassword()` | **Done** |

### Quy Tắc Nghiệp Vụ Chốt (Business Rules)
1. **Email Read-Only**: Email luôn ở dạng chỉ đọc. Render nhãn `Đã xác thực email` khi `emailVerified === true`.
2. **Role Data Scope**:
   - **Teacher**: Hiển thị và cập nhật thông tin ngân hàng `teacherBank` (`bankName`, `bankAccountNumber`, `bankAccountHolderName`).
   - **Student**: Hiển thị và cập nhật thông tin học sinh `studentProfile` (`schoolName`, `parentName`, `parentPhone`, `dateOfBirth`).
3. **Avatar Upload Validation**: Kiểm tra đuôi file (`jpeg`, `png`, `webp`, `gif`) và kích thước tối đa 5MB trước khi gửi request. Tự động invalidate cache `['profile']` để cập nhật ảnh trên toàn bộ ứng dụng.
4. **Password Revocation Flow**: Khi đổi mật khẩu thành công (phản hồi HTTP 204), Frontend hiển thị thông báo, tự động gọi `logout()` xóa session và điều hướng người dùng về `/login`.

---

## 7. Verification Results

- **Typecheck (`npm run typecheck`)**: **PASS** (0 errors)
- **Build (`npm run build`)**: **PASS** (`✓ built in 27.47s`)

---

## 8. Limitations & Blockers

- **Backend JWT Authentication Status**: Backend JWT đã hoạt động. Frontend gửi Bearer access token, tự refresh bằng refresh token và gọi riêng `PUT /api/users/me/bank` cho thông tin ngân hàng Teacher.

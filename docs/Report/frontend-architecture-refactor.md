# Frontend Feature-Based Architecture Refactor

**Date:** 2026-08-12
**Status:** Done

## Summary

Source đã chuyển sang feature-based architecture với Page sở hữu aggregate flow Hook và truyền controller xuống Feature Component. Refactor giữ nguyên route, endpoint, payload, response mapping, JSX content, DOM, `className`, CSS selector và UX hiện có.

```text
Route → Page → Aggregate Hook → Feature Component
                         └────→ Feature Service → API Client → Backend
```

## Composition và hạ tầng

- `src/app` được thay bằng các root rõ trách nhiệm: `src/App.tsx`, `src/routes`, `src/layouts` và `src/contexts`.
- Axios client, token storage và logger chuyển sang `src/services`.
- Shared UI chuyển sang `src/components/common`; global CSS entry là `src/index.css`, token/theme/shell nằm trong `src/styles`.
- Endpoint registry và route constants vẫn ở `src/shared/constants`; generated DTO vẫn ở `src/shared/api/generated`.
- Pages tiếp tục nhóm theo quyền: `public`, `student`, `teacher`, `admin`, `shared`.
- Compatibility barrels/path cũ và scaffold rỗng đã được xóa sau khi import source/test được migrate.
- Contract dùng qua nhiều module được chuẩn hóa trong `features/*/types`; type file-local tiếp tục colocate.
- Auth validation/storage nằm trong `features/auth/utils`; password policy dùng chung Auth/Profile nằm trong `src/utils`.
- Auth types được chia thành `dto/`, `models/`, `controllers/` và `sdk/`; module nội bộ import trực tiếp file sở hữu type, còn public barrel không export Backend DTO.
- Mọi feature ngoài Auth dùng file phẳng `types/<use-case>.types.ts`, import trực tiếp và không có nested type folder/barrel. Auth là ngoại lệ do token, session, Google Identity và mapping bảo mật.

## Feature flow

- Auth pages gọi `useLogin`, `useRegister`, email/password hooks và `useGoogleAuth`, sau đó truyền controller vào form/Google button.
- `ProfilePage` gọi `useProfileFlow`; `ProfileScreen` và `ActiveSessionsPanel` chỉ nhận controller/props.
- Landing, Health, Create Class và Notifications đều có aggregate flow hook do page/layout sở hữu.
- Auth/Profile service vẫn tách theo API use case; Classes dùng Backend thật, Notifications giữ mock mặc định/provisional API adapter.
- Generated DTO theo domain Auth/Users/Health/Classes được alias theo use case: Auth dùng `types/dto`, còn feature khác đặt alias cùng type FE trong `<use-case>.types.ts`.

Ma trận đầy đủ: [API data flow](../frontend-structure/api-data-flow.md).

## Architecture và UI safeguards

- Architecture test chặn page gọi service/Axios/storage/DTO, component import hook/service/context, root service import feature, exported contract ngoài `types`, utility import chéo feature, DTO viết tay, endpoint literal ngoài registry, nested/barrel types ngoài Auth, Auth internal barrel, path cũ và `.gitkeep` rỗng.
- Component/page tests tiếp tục bảo vệ Auth, guards/role, Profile, Notifications và Create Class handlers/navigation.
- Action placeholder tại Teacher Students/Tuition vẫn giữ nguyên trạng thái chưa có handler; refactor không tự thêm route hoặc UX mới.

## Logging và bảo vệ dữ liệu

Logger giữ contract `createLogger(scope)` và operation ID. API client chỉ ghi method/path/status/duration. Password, OTP, token, authorization, email đầy đủ, full name và PII không được ghi log; logger no-op trong test/production.

## Verification Results

| Command | Result |
|---|---|
| `npm run typecheck` | PASS |
| `npm run test:typecheck` | PASS |
| `npm test` | PASS — 22 files, 140 tests |
| `npm run lint` | PASS — 0 errors, 3 Fast Refresh warnings |
| `npm run check:api` | PASS |
| `npm run build` | PASS |
| `docker build .` | PASS |

Production/Docker build còn warning asset `/solution_background_2.png` được resolve runtime và chunk `vendor-ui` lớn hơn 500 kB; không làm build thất bại. `npm install` báo 3 high-severity dependency advisories; không tự động chạy breaking `npm audit fix` trong refactor này.
OpenAPI drift check chuẩn hóa LF/CRLF khi so sánh để không báo stale giả trên Windows; chế độ check vẫn không ghi generated files.

## Limitations

- Swagger Classes chưa biểu diễn chính xác mọi `required/nullable`; service dùng runtime guard và contract tests, không sửa generated schema thủ công.
- Notifications mặc định mock; API adapter chỉ provisional cho đến khi Backend công bố OpenAPI tag.
- Google sign-in và email delivery thật chưa được kiểm tra với external provider trong verification tự động; SDK lifecycle và API contract có Vitest mock/contract test.
- Hai `.docx` trong `docs` được giữ nguyên làm lịch sử; Markdown là nguồn chuẩn.

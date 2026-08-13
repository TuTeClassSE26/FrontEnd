# TuteClass Frontend — Vai trò từng tầng / folder

Tài liệu này là bản tra cứu nhanh về ranh giới trách nhiệm trong source Frontend. Luồng chi tiết của từng API được mô tả tại [API data flow](./frontend-structure/api-data-flow.md).

## Dependency rule

```text
routes → pages → aggregate feature hooks → feature components
                         │
                         └→ feature services → DTO aliases/models
                                                ↓
                              root API client + endpoint registry
                                                ↓
                                             Backend

Backend JSON → generated DTO → optional guard/mapper → DTO hoặc domain model → hook → component
```

- Dependency đi từ lớp lắp ghép giao diện vào lớp xử lý use case và hạ tầng, không đi ngược từ service lên page/component.
- Page gọi một aggregate flow hook khi có nghiệp vụ, sau đó truyền controller xuống feature screen; không gọi Axios, service, storage hay DTO trực tiếp.
- Component hiển thị dữ liệu và phát sự kiện; hook giữ state, mutation, validation và navigation của use case.
- Service là nơi gọi endpoint, ánh xạ DTO, kiểm tra field nullable/optional và chuyển lỗi Backend.
- `src/App.tsx`, `src/routes` và `src/contexts` tạo composition root. `AuthContext` được phép khởi tạo session service; page/component không được dùng ngoại lệ này.
- Tầng không có trách nhiệm thực tế có thể được bỏ qua. Trang tĩnh không cần hook/service rỗng.

---

## Composition root

Các folder cấp cao lắp ghép toàn ứng dụng nhưng không sở hữu UI nghiệp vụ của một feature.

| Folder / file | Vai trò |
|---|---|
| `src/App.tsx` | Gắn `AppProviders` và `AppRoutes` vào cây ứng dụng |
| `src/routes/AppRoutes.tsx` | Khai báo route công khai, route theo vai trò và page tương ứng |
| `src/routes/RouteGuards.tsx` | Chặn route theo session/quyền; route constants nằm riêng trong `shared/constants/routes.ts` |
| `src/contexts/` | Auth, Theme và provider toàn ứng dụng |
| `src/layouts/` | Khung giao diện cho Public, Student, Teacher và Admin |

---

## `src/pages`

Điểm vào của từng route. Page có nghiệp vụ gọi một aggregate flow hook và truyền controller xuống feature screen; page tĩnh có thể render component trực tiếp.

| Folder | Vai trò |
|---|---|
| `public/` | Landing, Auth, Health, Legal và các trang không yêu cầu đăng nhập |
| `student/` | Các route dành cho Student |
| `teacher/` | Các route dành cho Teacher |
| `admin/` | Các route dành cho Admin |
| `shared/` | Route dùng chung cho nhiều vai trò, ví dụ Profile |

**Không đặt trong page:** Axios call, endpoint literal, token/session storage, DTO Backend, mutation flow hoặc mapper response.

---

## `src/features`

Code được tổ chức theo nghiệp vụ. Mỗi feature chỉ tạo các lớp thực sự cần thiết.

```text
features/<feature>/
├── components/       # Screen, form và UI của feature
├── hooks/            # State và điều phối use case
├── services/         # Gọi API/provisional adapter và map dữ liệu
├── types/
│   ├── <use-case>.types.ts # DTO alias và type FE theo chức năng
│   └── errors.ts           # Error class dùng runtime nếu cần
└── utils/            # Helper/validation riêng của feature nếu cần
```

Type dùng qua nhiều module của một feature phải nằm trong `types/<use-case>.types.ts`; type chỉ dùng trong một file tiếp tục colocate. Module import trực tiếp file use case; feature ngoài Auth không có nested type folder hoặc `types/index.ts`.
Auth là ngoại lệ duy nhất, giữ `dto/models/controllers/sdk` do token, session, Google Identity và mapping bảo mật. Utility không được import chéo feature: helper dùng chung từ hai feature trở lên chuyển vào `src/utils/`.

| Feature | Trách nhiệm và trạng thái kết nối |
|---|---|
| `auth/` | Login, register, email verification, password recovery, Google Identity và session; dùng Backend thật |
| `profile/` | Hồ sơ, avatar, tài khoản ngân hàng, đổi mật khẩu và quản lý session; dùng Backend thật |
| `health/` | Kiểm tra trạng thái API; dùng Backend thật |
| `classes/` | Wizard Create Class dùng Backend thật: options, upload ảnh, create, draft và success restore |
| `notifications/` | Danh sách, preference và stream; mock là mặc định, API adapter hiện là provisional |
| `landing/` | Landing screen, section và tương tác/scroll; không tạo service vì không gọi API |
| `learning-progress/` | UI tiến độ học tập hiện có |
| `teaching/` | Nghiệp vụ giảng dạy; `teacher-classes/` tải lớp Teacher sở hữu và dùng chung selector URL, `teacher-students/` tải học viên đúng lớp đã chọn |
| `tuition/` | UI học phí hiện có |

Các compatibility barrel cũ đã được xóa sau khi toàn bộ source và test chuyển sang import module theo use case.

---

## Hạ tầng dùng chung

Hạ tầng dùng lại giữa nhiều feature được chia theo trách nhiệm, không gom toàn bộ vào `shared`.

| Folder / file | Vai trò |
|---|---|
| `src/services/apiClient.ts` | Axios transport, Bearer header, refresh/retry và lifecycle logging |
| `src/services/authTokenStorage.ts` | Đọc/ghi token tập trung; không dùng trực tiếp từ page/component |
| `src/services/logger.ts` | Logger development-only theo `createLogger(scope)` và redaction dữ liệu nhạy cảm |
| `src/components/common/` | UI primitive hoặc component thực sự dùng chung |
| `src/shared/api/generated/` | TypeScript declaration sinh từ OpenAPI theo domain: Auth, Users, Health và Classes; không sửa thủ công |
| `src/shared/constants/endpoints/` | Registry endpoint theo domain và builder cho endpoint động |
| `src/shared/constants/routes.ts` | Route constants và helper điều hướng theo vai trò |
| `src/utils/` | Pure helper dùng bởi nhiều feature, hiện gồm password validation dùng chung Auth/Profile |
| `src/styles/` | Token, theme và shell CSS toàn cục |
| `src/index.css` | CSS entry import style toàn cục theo thứ tự ổn định |

---

## `tests`

Test được tổ chức gần với ranh giới source mà nó bảo vệ.

| Folder | Vai trò |
|---|---|
| `features/` | Test hook, service, mapper và component theo feature |
| `pages/` | Test route page và hành vi lắp ghép |
| `shared/` | Test API client, logger, generated contract và hạ tầng dùng chung |
| `architecture/` | Bảo vệ dependency rule, endpoint registry, DTO boundary và scaffold rule |
| `mocks/` | Mock server/handler dùng trong test |
| `test-utils/` | Helper render và fixture dùng lại |

---

## Root repo (ngoài `src`)

| File / folder | Vai trò |
|---|---|
| `openapi/openapi.json` | Snapshot contract đầy đủ từ Swagger Backend; file máy sinh, không sửa thủ công |
| `scripts/` | Sinh DTO theo domain và kiểm tra contract drift |
| `docs/` | Kiến trúc, data flow, Git workflow, nghiên cứu và development report |
| `Dockerfile` / `compose.yaml` / `nginx/` | Build và phục vụ production container |
| `.github/workflows/` | CI của Frontend |
| `package.json` | Scripts, dependencies và metadata Node project |
| `vite.config.ts` / `tsconfig*.json` / `eslint.config.js` | Cấu hình build, TypeScript và lint |
| `.env.example` | Mẫu biến môi trường được phép công khai; `.env` thật không commit |
| `README.md` | Onboarding nhanh và các lệnh vận hành chính |
| `BackEnd/` | Source Backend local để đối chiếu contract; không phải một phần source FE và được gitignore |

## Quy tắc đặt code mới

1. Bắt đầu từ use case và feature sở hữu nghiệp vụ, không bắt đầu bằng việc tạo một folder dùng chung.
2. Endpoint mới phải vào `src/shared/constants/endpoints/`, không rải chuỗi `/api/...` trong feature.
3. Feature ngoài Auth alias request/response từ generated schema trong `types/<use-case>.types.ts`; không viết lại response interface trùng contract.
4. DTO giống hoàn toàn nhu cầu FE được dùng trực tiếp; chỉ tạo model/mapper khi có chuyển đổi, dữ liệu nhạy cảm hoặc runtime guard thực sự cần.
5. Password, OTP, token, authorization, verification token và PII không được ghi log.
6. Feature chưa có OpenAPI contract chỉ giữ model/command nội bộ và provisional adapter; không giả lập DTO Backend như thể contract đã ổn định.
7. Không tạo scaffold hoặc `.gitkeep` rỗng để “đủ cấu trúc”.
8. Exported type dùng chung trong feature phải vào file use case trong `types/`; type file-local được giữ cạnh implementation.
9. Utility riêng không được import chéo feature; chuyển helper thực sự dùng chung lên `src/utils/`.
10. Feature ngoài Auth không tạo type barrel; source/test import thẳng `<use-case>.types.ts`.
11. OpenAPI mô tả sai `required/nullable` phải được sửa từ BE; FE không chỉnh generated schema thủ công.

## Tài liệu liên quan

- [Kiến trúc Frontend chi tiết](./frontend-structure/frontend-project-structure.md)
- [Ma trận Route → Endpoint → DTO](./frontend-structure/api-data-flow.md)
- [Git workflow cho Frontend](./GIT_WORKFLOW.md)
- [Quy chuẩn development report](./Report/README.md)

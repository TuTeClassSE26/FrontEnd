# TuteClass Frontend — Vai trò từng tầng / folder

Tài liệu này là bản tra cứu nhanh về ranh giới trách nhiệm trong source Frontend. Luồng chi tiết của từng API được mô tả tại [API data flow](./frontend-structure/api-data-flow.md).

## Dependency rule

```text
app/router → pages → feature components → feature hooks → feature services
                                                    │             │
                                                    ↓             ↓
                                              feature models   DTO aliases
                                                                  ↓
                                          shared API client + endpoint registry
                                                                  ↓
                                                               Backend

Backend JSON → generated DTO → service mapper → domain model → hook → component
```

- Dependency đi từ lớp lắp ghép giao diện vào lớp xử lý use case và hạ tầng, không đi ngược từ service lên page/component.
- Page chỉ lắp ghép layout hoặc feature screen; không gọi Axios, service, storage hay DTO trực tiếp.
- Component hiển thị dữ liệu và phát sự kiện; hook giữ state, mutation, validation và navigation của use case.
- Service là nơi gọi endpoint, ánh xạ DTO, kiểm tra field nullable/optional và chuyển lỗi Backend.
- `src/app` là composition root nên provider toàn cục có thể khởi tạo session service. Đây không phải lý do để page gọi service trực tiếp.
- Tầng không có trách nhiệm thực tế có thể được bỏ qua. Trang tĩnh không cần hook/service rỗng.

---

## `src/app`

Điểm lắp ghép toàn ứng dụng: router, provider, layout và route guard. Không đặt UI nghiệp vụ của một feature tại đây.

| Folder / file | Vai trò |
|---|---|
| `App.tsx` | Gắn router vào cây ứng dụng |
| `router.tsx` | Khai báo route công khai, route theo vai trò và page tương ứng |
| `providers/` | Khởi tạo context toàn cục như Auth, Theme và các provider ứng dụng |
| `guards/` | Chặn route theo trạng thái đăng nhập và quyền; không chứa endpoint hay business flow |
| `layouts/` | Khung giao diện dùng chung cho Public, Student, Teacher và Admin |

---

## `src/pages`

Điểm vào của từng route. Page nên mỏng: đặt title/layout và render feature screen hoặc component phù hợp.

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
├── services/         # Gọi API/mock adapter và map dữ liệu
├── types/
│   ├── dto/          # DTO theo use case, alias generated OpenAPI
│   ├── models.ts     # Model/command dùng trong Frontend
│   ├── errors.ts     # Lỗi nghiệp vụ của feature nếu có
│   └── index.ts      # Public exports
├── utils/            # Hàm thuần riêng của feature nếu cần
└── validation/       # Schema/rule validation nếu cần
```

| Feature | Trách nhiệm và trạng thái kết nối |
|---|---|
| `auth/` | Login, register, email verification, password recovery, Google Identity và session; dùng Backend thật |
| `profile/` | Hồ sơ, avatar, tài khoản ngân hàng, đổi mật khẩu và quản lý session; dùng Backend thật |
| `health/` | Kiểm tra trạng thái API; dùng Backend thật |
| `classes/` | Luồng Create Class; hiện dùng mock adapter, chưa tự khai báo DTO Backend |
| `notifications/` | Danh sách, preference và stream; mock là mặc định, API adapter hiện là provisional |
| `landing/` | Landing screen, section và tương tác/scroll; không tạo service vì không gọi API |
| `learning-progress/` | UI tiến độ học tập hiện có |
| `teaching/` | UI nghiệp vụ giảng dạy hiện có |
| `tuition/` | UI học phí hiện có |

Một số file barrel/facade được giữ để tương thích import cũ. Code mới nên import module theo use case thay vì tiếp tục dồn logic vào các barrel này.

---

## `src/shared`

Hạ tầng và thành phần dùng lại giữa nhiều feature. Không đặt business flow chỉ thuộc một feature tại đây.

| Folder / file | Vai trò |
|---|---|
| `api/generated/` | TypeScript declaration sinh từ OpenAPI theo domain: Auth, Users và Health; không sửa thủ công |
| `components/` | UI primitive hoặc component thực sự dùng chung |
| `constants/endpoints/` | Registry endpoint theo domain và builder cho endpoint động |
| `constants/routes.ts` | Route constants và helper điều hướng theo vai trò |
| `services/apiClient.ts` | Axios transport, Bearer header, refresh/retry và lifecycle logging |
| `services/tokenStorage.ts` | Đọc/ghi token tập trung; không dùng trực tiếp từ page/component |
| `services/logger.ts` | Logger development-only và redaction dữ liệu nhạy cảm |
| `hooks/` | Compatibility hoặc hook dùng chung thật sự; health logic chính nằm trong feature Health |
| `styles/` | Token và style toàn cục |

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
3. Feature dùng Backend thật phải alias request/response từ generated schema trong `types/dto/<use-case>.dto.ts`; không viết lại response interface trùng contract.
4. Generated DTO chỉ mô tả JSON transport. Component nhận domain model đã được service kiểm tra và ánh xạ.
5. Password, OTP, token, authorization, verification token và PII không được ghi log.
6. Feature chưa có OpenAPI contract chỉ giữ model/command nội bộ và mock/provisional adapter; không giả lập DTO Backend như thể contract đã ổn định.
7. Không tạo scaffold hoặc `.gitkeep` rỗng để “đủ cấu trúc”.

## Tài liệu liên quan

- [Kiến trúc Frontend chi tiết](./frontend-structure/frontend-project-structure.md)
- [Ma trận Route → Endpoint → DTO](./frontend-structure/api-data-flow.md)
- [Git workflow cho Frontend](./GIT_WORKFLOW.md)
- [Quy chuẩn development report](./Report/README.md)


# Cấu trúc Frontend TuteClass

Markdown này là nguồn kiến trúc chuẩn của dự án. Hai file `.docx` trong `docs` chỉ là tài liệu lịch sử.

Bản tra cứu nhanh trách nhiệm của từng tầng và folder nằm tại [TuteClass Frontend — Vai trò từng tầng / folder](../STRUCTURE.md).

## 1. Luồng chuẩn

```text
User
  → Router
  → Route Page
  → Feature Component
  → Use-case Hook
  → Use-case Service
  → DTO / Domain Model
  → Shared API Client
  → Backend
```

Một tầng có thể được bỏ qua khi không có trách nhiệm tương ứng. Trang tĩnh không cần tạo hook/service giả chỉ để đủ cây thư mục.

## 2. Trách nhiệm

| Tầng | Trách nhiệm | Không được làm |
|---|---|---|
| `app/` | Router, guards, layouts, providers | Chứa nghiệp vụ của một màn hình |
| `pages/` | Entry point của route, lắp ghép feature screen | Gọi Axios, service, storage hoặc DTO trực tiếp |
| `features/*/components` | UI và chuyển sự kiện cho hook | Tự đặt endpoint hoặc map wire DTO |
| `features/*/hooks` | State, query/mutation, validation flow, navigation và log nghiệp vụ | Gọi Axios trực tiếp |
| `features/*/services` | Tạo payload, gọi endpoint, kiểm tra response và map model | Chứa state/render React |
| `features/*/types` | DTO alias theo use case, model và error | Viết lại response đã có trong OpenAPI |
| `shared/services` | Axios transport, token, refresh/retry và logger | Chứa API nghiệp vụ của một feature |
| `shared/constants` | Route và endpoint registry | Chứa component hoặc side effect |

## 3. Cấu trúc thực tế

```text
src/
├── app/
│   ├── guards/
│   ├── layouts/
│   ├── providers/
│   └── router.tsx
├── pages/
│   ├── public/
│   ├── shared/
│   ├── student/
│   ├── teacher/
│   └── admin/
├── features/
│   └── <feature>/
│       ├── components/
│       ├── hooks/
│       ├── services/
│       ├── types/
│       │   ├── dto/
│       │   │   ├── <use-case>.dto.ts
│       │   │   └── index.ts
│       │   ├── models.ts
│       │   ├── errors.ts
│       │   └── index.ts
│       └── utils/
└── shared/
    ├── api/generated/
    ├── components/
    ├── constants/endpoints/
    ├── services/
    └── styles/
```

Chỉ tạo folder khi feature thật sự cần. Repository không giữ `.gitkeep` để dựng trước feature chưa được triển khai.

## 4. DTO và OpenAPI

- `openapi/openapi.json` là snapshot đầy đủ của contract Backend, không sửa thủ công.
- `shared/api/generated/{auth,users,health}.schema.d.ts` được sinh theo domain Backend.
- Developer sử dụng DTO qua alias theo use case, ví dụ `login.dto.ts`, `profile-details.dto.ts`, `sessions.dto.ts`.
- Request/response Backend không được khai báo lại bằng interface viết tay.
- Classes chưa có contract và Notifications chưa xuất hiện trong OpenAPI nên chỉ dùng model nội bộ; Notifications API adapter được đánh dấu provisional.
- Service phải kiểm tra field generated optional/nullable trước khi tạo model hoặc lưu token.

## 5. Endpoint và API client

Endpoint chỉ được khai báo tại:

```text
src/shared/constants/endpoints/
├── auth.endpoints.ts
├── users.endpoints.ts
├── health.endpoints.ts
├── notifications.endpoints.ts
└── index.ts
```

Endpoint có tham số dùng builder function và phải encode identifier. `apiClient.ts` chỉ quản lý base URL, Bearer header, refresh rotation, retry và lifecycle log.

## 6. Logging

- Logger chỉ bật trong development, tắt trong test và production.
- API lifecycle chỉ ghi method, path không query, status và duration.
- Hook ghi submit, tên field validation lỗi, success/failure và navigation.
- Không ghi body/header, password, OTP, authorization, access/refresh token, Google ID token hoặc verification token.
- Email phải mask; full name và PII không cần thiết phải loại bỏ.

## 7. Compatibility và kiểm tra kiến trúc

- Barrel cũ như `authService.ts`, `profileService.ts`, `useProfile.ts` chỉ giữ để tương thích; source mới import module use case trực tiếp.
- `tests/architecture/frontendStructure.test.ts` chặn page vượt tầng, endpoint literal nằm sai chỗ, catch-all DTO/type và `.gitkeep` scaffold.
- Ma trận route, hook, service, endpoint và DTO nằm tại [API data flow](./api-data-flow.md).

## 8. Verification bắt buộc

```powershell
npm run typecheck
npm run test:typecheck
npm test
npm run lint
npm run check:api
npm run build
docker build .
```

Chỉ ghi `PASS` vào report khi lệnh thực sự chạy thành công.

# Cấu trúc dự án Frontend — Feature-Based Architecture

Tài liệu này mô tả cấu trúc refactor đang được áp dụng trong source. Mục tiêu là phân định rõ composition, UI, nghiệp vụ và hạ tầng mà không thay đổi route, API contract, DOM, nội dung, `className`, CSS selector hoặc UX.

## 1. Luồng chuẩn

```text
Route → Page → Aggregate Hook → Feature Component
                         └────→ Feature Service → API Client → Backend

Backend JSON → Generated DTO → optional guard/mapper → DTO hoặc domain model → Hook controller → Component
```

- Page gọi aggregate flow hook và truyền controller xuống component.
- Component chỉ render và phát callback; không import hook, service, Axios, storage hoặc generated DTO.
- Hook giữ query/mutation, state nghiệp vụ, validation flow, navigation và log.
- Service tạo payload, gọi endpoint, kiểm tra field nullable/optional và map DTO sang model/error.
- Tầng không có trách nhiệm thực tế được phép bỏ qua; trang tĩnh không cần hook/service rỗng.

## 2. Cấu trúc `src/`

```text
src/
├── App.tsx
├── main.tsx
├── index.css
├── assets/
├── components/
│   └── common/                     # UI thực sự dùng chung
├── contexts/                       # AuthContext, ThemeContext, AppProviders
├── layouts/                        # Public, Student, Teacher, Admin shells
├── routes/                         # AppRoutes và RouteGuards
├── pages/
│   ├── public/
│   ├── student/
│   ├── teacher/
│   ├── admin/
│   └── shared/
├── features/
│   └── <feature>/
│       ├── components/
│       ├── hooks/
│       ├── services/
│       ├── types/
│       │   ├── <use-case>.types.ts
│       │   └── errors.ts
│       └── utils/
├── services/                       # apiClient, authTokenStorage, logger
├── utils/                          # Pure helper dùng bởi nhiều feature
├── shared/
│   ├── api/generated/              # Auth, Users, Health, Classes schemas
│   └── constants/                  # routes và endpoint registry
└── styles/                         # tokens, theme, shell CSS
```

Chỉ tạo folder khi có code thực tế. Không dùng `.gitkeep` hoặc scaffold rỗng để dựng trước feature.

## 3. Trách nhiệm từng tầng

| Tầng | Được làm | Không được làm |
|---|---|---|
| `routes/` | Khai báo route và guard session/role | Chứa business flow hoặc endpoint |
| `pages/` | Gọi aggregate hook, truyền controller vào feature screen | Gọi service/Axios/storage/DTO trực tiếp |
| `features/*/components` | Render UI, giữ form instance/modal/DOM ref thuần UI, phát callback | Import hook/service hoặc map Backend DTO |
| `features/*/hooks` | Query/mutation, state, validation flow, navigation, operation log | Chứa JSX hoặc gọi Axios trực tiếp |
| `features/*/services` | Gọi API/provisional adapter; guard/map DTO khi cần | Chứa React state/render |
| `features/*/types` | Controller, domain model, error và DTO alias theo use case | Viết lại response đã có trong OpenAPI |
| `services/` | Axios transport, Bearer/refresh-retry, token storage và logger | Import feature hoặc chứa business logic |
| `utils/` | Pure helper dùng bởi nhiều feature | Helper chỉ thuộc một feature |
| `shared/` | Generated API types, route constants và endpoint registry | Chứa UI hoặc flow nghiệp vụ |

Type được dùng qua nhiều module trong cùng feature phải nằm trong file phẳng `types/<use-case>.types.ts`. File này chứa DTO alias và type FE của chức năng; component props, hook options hoặc mapper type chỉ dùng trong một file tiếp tục colocate. Module import trực tiếp file use case, không dùng barrel.
Auth là ngoại lệ duy nhất, giữ cấu trúc `dto/models/controllers/sdk` vì token, session, Google Identity và mapping bảo mật. Utility riêng của feature không được import từ feature khác; helper dùng chung phải chuyển lên `src/utils`.

## 4. DTO, endpoint và API client

- `openapi/openapi.json` là snapshot đầy đủ của Backend contract; không sửa thủ công.
- `src/shared/api/generated/{auth,users,health,classes}.schema.d.ts` là artifact máy sinh theo Backend domain.
- Feature ngoài Auth alias DTO trong `types/<use-case>.types.ts`; DTO giống nhu cầu FE được dùng trực tiếp.
- Model/mapper chỉ tồn tại khi có đổi cấu trúc, chuẩn hóa, dữ liệu nhạy cảm hoặc runtime guard. OpenAPI sai `required/nullable` phải sửa từ BE, không chỉnh generated file.
- Endpoint chỉ khai báo trong `src/shared/constants/endpoints/`; endpoint động dùng builder function.
- `src/services/apiClient.ts` chỉ xử lý transport, Bearer header, refresh/retry và lifecycle logging.
- Classes dùng Backend thật qua `create-options`, upload ảnh và create; service giữ runtime guard vì Swagger Classes chưa biểu diễn chính xác mọi `required/nullable`. Notifications mặc định mock; API adapter vẫn provisional.

## 5. Logger

Hook và service dùng logger tập trung thay cho `console.log`:

```ts
const logger = createLogger('ProfileFlow');
logger.info('profile.submit', { operationId, action: 'update-profile' });
```

- Logger chỉ hoạt động ở development; test và production là no-op.
- API lifecycle chỉ ghi method, path không query, status và duration; không ghi body/header.
- Password, OTP, authorization, access/refresh token, Google ID token và verification token bị redacted.
- Email được mask; full name và PII không cần thiết bị loại bỏ.

## 6. Bảo vệ UI và hành vi

- Refactor cấu trúc không được đổi JSX text, DOM, `className`, CSS selector, route, endpoint, payload hoặc navigation.
- `tests/architecture/frontendStructure.test.ts` chặn import vượt tầng, endpoint literal, exported contract ngoài `types/`, utility import chéo feature, DTO viết tay, cấu trúc cũ và scaffold rỗng.
- Component/page tests tiếp tục bảo vệ handler và navigation hiện có. Nút placeholder vốn chưa có handler vẫn giữ nguyên; không tự đoán route hoặc thêm UX mới.

## 7. Verification bắt buộc

```powershell
npm run typecheck
npm run test:typecheck
npm test
npm run lint
npm run check:api
npm run build
docker build .
```

Chỉ ghi `PASS` vào report khi lệnh đã thực sự chạy thành công.

## 8. Tài liệu liên quan

- [Vai trò từng tầng/folder](./STRUCTURE.md)
- [Frontend project structure](./frontend-structure/frontend-project-structure.md)
- [API data flow](./frontend-structure/api-data-flow.md)
- [Frontend architecture refactor report](./Report/frontend-architecture-refactor.md)

Các file `.docx` trong `docs` được giữ làm tài liệu lịch sử. Markdown hiện hành là nguồn mô tả kiến trúc chuẩn.

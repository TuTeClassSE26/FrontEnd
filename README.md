# TuteClass Frontend

Frontend React + TypeScript cho hệ thống quản lý lớp học TuteClass. Dự án sử dụng Vite, React Router, React Query, Ant Design, Axios, Vitest, MSW và OpenAPI-generated types.

## Trạng thái tích hợp

| Feature | Nguồn dữ liệu | Trạng thái |
|---|---|---|
| Authentication | Backend API | Login, register, email verification, OTP reset password, Google GIS và session |
| Users/Profile | Backend API | Hồ sơ, ngân hàng Teacher, avatar, đổi mật khẩu và active sessions |
| Health | Backend API | `GET /api/Health/ping` |
| Classes | Mock nội bộ | Backend chưa công bố Create Class contract trong OpenAPI |
| Notifications | Mock mặc định | Có provisional API adapter nhưng chưa có OpenAPI contract |

Frontend không tự đoán endpoint hoặc DTO production cho feature chưa có contract Backend.

## Kiến trúc

Luồng điều phối mặc định của feature kết nối Backend:

```text
Route → Page → aggregate Hook → Feature Component
                         └────→ Feature Service → API Client → Backend
                         Generated DTO → optional Model
```

- `src/routes`: route tree và guards xác thực/phân quyền.
- `src/layouts`: shell cho Public, Student, Teacher và Admin.
- `src/contexts`: Auth, Theme và composition providers.
- `src/pages`: route entry point; page gọi aggregate hook rồi truyền controller xuống feature component.
- `src/features`: component, hook, service và file type theo nghiệp vụ; ngoài Auth dùng `types/<use-case>.types.ts` phẳng.
- `src/services`: Axios client, token storage và logger dùng chung; không chứa business logic của feature.
- `src/components/common`: UI thực sự dùng chung giữa nhiều feature.
- `src/shared`: endpoint/route constants và generated OpenAPI types.
- `src/utils`: pure helper dùng bởi nhiều feature; helper riêng nằm trong `<feature>/utils`.
- `src/styles` và `src/index.css`: CSS toàn cục; CSS riêng nằm cạnh feature component.
- `openapi/openapi.json`: snapshot đầy đủ của Backend contract, không sửa thủ công.
- `tests/architecture`: kiểm tra tự động các ranh giới kiến trúc và đường dẫn cũ.

Ngoài Auth, DTO alias và type FE được đặt cùng nhau theo use case, ví dụ `profile.types.ts`, `sessions.types.ts` và `health.types.ts`; không dùng type barrel. Auth giữ `dto/models/controllers/sdk` như ngoại lệ vì token, session, Google Identity và mapping bảo mật. Generated schema vẫn được quản lý theo domain Backend: Auth, Users và Health.

Đọc chi tiết tại:

- [Vai trò từng tầng / folder](./docs/STRUCTURE.md)
- [Cấu trúc Frontend](./docs/frontend-structure/frontend-project-structure.md)
- [Ma trận luồng dữ liệu FE ↔ BE](./docs/frontend-structure/api-data-flow.md)
- [Report kiến trúc gần nhất](./docs/Report/frontend-architecture-refactor.md)

## Yêu cầu môi trường

- Node.js 22
- npm 10 trở lên
- Backend TuteClass khi sử dụng Auth/Profile/Health API
- Docker Desktop nếu chạy production container

## Cài đặt và chạy local

```powershell
npm ci
Copy-Item .env.example .env
npm run dev
```

Frontend local chạy tại [http://localhost:3000](http://localhost:3000). Backend mặc định được gọi tại `http://localhost:8080`.

Sau khi thay đổi biến `VITE_*`, cần khởi động lại Vite vì các giá trị này được nhúng vào bundle tại build time.

## Biến môi trường

| Biến | Mặc định | Mục đích |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:8080` | Base URL của Backend API |
| `VITE_GOOGLE_CLIENT_ID` | Rỗng | Web OAuth Client ID dùng cho Google Identity Services |
| `VITE_NOTIFICATION_MODE` | `mock` | `mock` hoặc provisional API mode của Notifications |
| `VITE_CLASS_MODE` | `mock` | `mock`; API mode khóa submit cho đến khi Backend có contract |
| `FRONTEND_PORT` | `8081` | Cổng host khi chạy Docker Compose |

Không đặt Client Secret, JWT secret, mật khẩu database hoặc dữ liệu bí mật trong biến `VITE_*`; chúng xuất hiện trong bundle trình duyệt. Không commit `.env`.

### Google Login

`VITE_GOOGLE_CLIENT_ID` phải là OAuth Client ID loại Web application và phải khớp cấu hình Backend.

Google Cloud Console cần khai báo đúng Authorized JavaScript origins:

- Local Vite: `http://localhost:3000`
- Docker: `http://localhost:8081`

Authorized redirect URI không thay thế JavaScript origin của Google GIS button.

## Docker production

Docker image build Vite bundle bằng Node 22 và phục vụ static files bằng Nginx.

```powershell
Copy-Item .env.example .env
docker compose -f compose.yaml up --build
```

- Frontend: [http://localhost:8081](http://localhost:8081)
- Container health check: [http://localhost:8081/healthz](http://localhost:8081/healthz)
- Nginx fallback về `index.html` cho React Router client-side routes.

Có thể build image độc lập:

```powershell
docker build .
```

Các build argument hiện được Dockerfile hỗ trợ trực tiếp là `VITE_API_BASE_URL`, `VITE_NOTIFICATION_MODE` và `VITE_GOOGLE_CLIENT_ID`. Classes giữ fallback `mock` trong production image hiện tại.

## OpenAPI và DTO

Nguồn contract ưu tiên:

1. Backend controller, models và validators.
2. Swagger live tại `http://localhost:8080/swagger/v1/swagger.json`.
3. Snapshot `openapi/openapi.json`.

Các lệnh:

```powershell
npm run generate:api        # Swagger live → snapshot + generated domain schemas
npm run generate:api:local  # Snapshot local → generated domain schemas
npm run check:api           # Chỉ kiểm tra drift, không ghi file
```

Generated files nằm trong `src/shared/api/generated/` và không được sửa thủ công. Endpoint runtime được quản lý theo domain trong `src/shared/constants/endpoints/`.

DTO giống hoàn toàn nhu cầu FE được dùng trực tiếp. Model/mapper chỉ được tạo khi cần đổi cấu trúc, chuẩn hóa, tách dữ liệu nhạy cảm hoặc kiểm tra runtime; sai lệch `required/nullable` phải sửa từ OpenAPI phía Backend.

## Kiểm thử và chất lượng

```powershell
npm run typecheck
npm run test:typecheck
npm test
npm run test:watch
npm run lint
npm run check:api
npm run build
docker build .
```

Cấu trúc test:

- `tests/features`: contract, hook/component và feature behavior.
- `tests/pages`: route access và page behavior.
- `tests/shared`: API client, logger và OpenAPI generator.
- `tests/architecture`: ranh giới page/component/hook/service/DTO và endpoint registry.
- `tests/mocks`: MSW handlers.
- `tests/test-utils`: render helpers cho Router, React Query và ThemeProvider.

Kết quả verification gần nhất: 22 Vitest files/131 tests; typecheck, test typecheck, lint, API drift check, production build và Docker build đều PASS. Chi tiết nằm trong [report kiến trúc](./docs/Report/frontend-architecture-refactor.md).

## Logging và bảo vệ dữ liệu

- Logger chỉ bật trong development, tắt trong test và production.
- API lifecycle chỉ ghi method, path không query, status và duration.
- Không log request/response body, header, password, OTP, authorization hoặc token.
- Email được mask; full name và PII không cần thiết bị loại bỏ.

## Tài liệu

- [Vai trò từng tầng / folder](./docs/STRUCTURE.md)
- [Git workflow cho Frontend](./docs/GIT_WORKFLOW.md)
- [Quy chuẩn development report](./docs/Report/README.md)
- [Authentication](./docs/Report/authentication.md)
- [Password flows](./docs/Report/password.md)
- [Users/Profile](./docs/Report/users-profile.md)
- [Create Class mock research](./docs/class-management/Nghien_cuu_Create_Class_FE.md)

Các file `.docx` trong `docs` là tài liệu lịch sử. Markdown và OpenAPI hiện hành là nguồn tham chiếu chính.

# TuteClass Frontend

Frontend React 19 + TypeScript cho hệ thống quản lý lớp học TuteClass. Dự án sử dụng Vite 8, React Router, React Query, Ant Design, Axios, SignalR, Vitest và Oxlint.

## Trạng thái tích hợp

| Feature | Nguồn dữ liệu | Trạng thái |
|---|---|---|
| Authentication | Backend API | Login, register, email verification, OTP reset password, Google GIS và session |
| Users/Profile | Backend API | Hồ sơ, ngân hàng Teacher, avatar, đổi mật khẩu và active sessions |
| Classes | Backend API | Wizard tạo lớp, options động, upload ảnh và lưu draft/success trong phiên |
| Notifications | Khung tính năng | UI và hạ tầng realtime đang được hoàn thiện |

Frontend không tự đoán endpoint hoặc DTO production cho feature chưa có contract Backend.

## Kiến trúc

Luồng phụ thuộc mặc định của feature kết nối Backend:

```text
app/router
   ↓
features/*/pages
   ↓
features/*/components + hooks
   ↓
features/*/api + types
   ↓
services/api
```

- `src/app`: composition, global providers và router.
- `src/features`: business domain, chia theo `api/components/hooks/pages/services/types/utils`.
- `src/services`: API client, token storage, logger và realtime dùng chung.
- `src/shared`: guards, constants, reusable components và layouts.
- `src/config`: cấu hình môi trường, React Query và Ant Design.
- `src/styles`: biến thiết kế và CSS toàn cục.

Đọc chi tiết tại:

- [Quy chuẩn kiến trúc](./READMEv1.md)
- [Quy tắc cấu trúc feature](./docs/FEATURE_STRUCTURE_RULES.md)

## Yêu cầu môi trường

- Node.js 22
- npm 10 trở lên
- Backend TuteClass khi sử dụng Auth/Profile/Health/Classes API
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
| `VITE_SIGNALR_URL` | `http://localhost:8080` | Base URL của SignalR hubs |
| `VITE_GOOGLE_CLIENT_ID` | Rỗng | Web OAuth Client ID dùng cho Google Identity Services |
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

Các build argument hiện được Dockerfile hỗ trợ trực tiếp là `VITE_API_BASE_URL`, `VITE_SIGNALR_URL` và `VITE_GOOGLE_CLIENT_ID`.

## Kiểm thử và chất lượng

```powershell
npm test
npm run test:watch
npm run lint
npm run build
docker build .
```

Bộ test tập trung vào ranh giới kiến trúc, API Auth/Classes, guards, session cache và các trạng thái nghiệp vụ chính.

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
- [Create Class integration](./docs/class-management/Nghien_cuu_Create_Class_FE.md)

Các file `.docx` và report cũ trong `docs` chỉ mang tính lịch sử. `READMEv1.md` và `docs/FEATURE_STRUCTURE_RULES.md` là nguồn quy chuẩn hiện hành.

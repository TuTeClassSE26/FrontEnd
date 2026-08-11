# DemoCICD Frontend

Frontend React 18 + Vite cho hệ thống quản lý lớp học.

## Yêu cầu

- Node.js 22 và npm 10+
- Docker Desktop (chỉ cần khi chạy container)

## Chạy local

```powershell
npm ci
Copy-Item .env.example .env
npm run dev
```

Ứng dụng local chạy tại `http://localhost:3000`.

Để sử dụng API thật, Backend cần chạy tại địa chỉ được cấu hình trong
`VITE_API_BASE_URL` (mặc định là `http://localhost:8080`). Sau khi thay đổi
các biến môi trường, cần khởi động lại Vite.

## Các lệnh kiểm tra

```powershell
npm run lint
npm run typecheck
npm run test:typecheck
npm test
npm run test:watch
npm run build
npm run check:api
```

`npm run build` tạo thư mục `dist/`. `generate:api` lấy Swagger live và cập nhật snapshot; `generate:api:local` sinh DTO-only schema Auth/Users/Health từ `openapi/openapi.json`; `check:api` chỉ kiểm tra contract drift. Snapshot OpenAPI vẫn giữ contract đầy đủ và không được chỉnh thủ công.

## Cấu trúc test

Tất cả test FE nằm trong `tests/`. Unit test feature được nhóm theo `tests/features/<feature>/`; test trang được đặt theo vai trò ở `tests/pages/<public|student|teacher|admin>/`. Dùng `tests/fixtures` cho dữ liệu mẫu, `tests/mocks` cho HTTP mock bằng MSW và `tests/test-utils/render.tsx` để render component có router, theme và React Query.

## Docker production

Các biến `VITE_*` được Vite nhúng vào bundle khi build image. Cập nhật `.env` trước khi chạy Docker, sau đó:

```powershell
docker compose up --build
```

Frontend được phục vụ bởi Nginx tại `http://localhost:8081`; health endpoint là `http://localhost:8081/healthz`. Nginx trả về `index.html` cho các URL client-side như `/student/overview`.

## Biến môi trường

| Biến | Mặc định | Mục đích |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `http://localhost:8080` | Base URL của API backend |
| `VITE_NOTIFICATION_MODE` | `mock` | Chế độ thông báo (`mock` hoặc API thực) |
| `VITE_GOOGLE_CLIENT_ID` | Không có | OAuth Client ID loại Web application dùng cho Google Identity Services; phải khớp Client ID của Backend |
| `FRONTEND_PORT` | `8081` | Cổng host của container frontend |

Không commit `.env`; dùng `.env.example` làm mẫu. Nhóm có thể gửi riêng file
`.env` dùng chung cho các thành viên. Không đặt Client Secret, JWT secret, mật
khẩu database hoặc dữ liệu bí mật khác trong các biến `VITE_*` vì chúng được
nhúng vào bundle frontend.

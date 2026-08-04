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

Ứng dụng local chạy tại `http://localhost:5173`.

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

`npm run build` tạo thư mục `dist/`. Lệnh `generate:api:local` sinh lại kiểu TypeScript từ `openapi/openapi.json`; chỉ chạy nó khi API schema thay đổi.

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
| `VITE_AUTH_MODE` | `mock` | Chế độ xác thực (`mock` hoặc API thực) |
| `VITE_NOTIFICATION_MODE` | `mock` | Chế độ thông báo (`mock` hoặc API thực) |
| `FRONTEND_PORT` | `8081` | Cổng host của container frontend |

Không commit `.env`; dùng `.env.example` làm mẫu.

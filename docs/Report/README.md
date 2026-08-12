# Quy chuẩn Development Report — TuteClass Frontend

Report phải phản ánh source thực tế, contract, quyết định kiến trúc và các lệnh verification đã chạy.

## 1. Kiến trúc chuẩn

```text
route → page → aggregate hook → feature component
                         └────→ feature service → DTO/model → API client → Backend
```

- Page gọi aggregate hook và truyền controller xuống feature component.
- Component render UI và phát callback qua props; không import hook/service.
- Hook quản lý state, query/mutation, validation flow, navigation và log nghiệp vụ.
- Service tạo payload, gọi endpoint, kiểm tra DTO và map domain model.
- API client chỉ xử lý transport, token, refresh/retry và lifecycle log.
- Tầng không cần thiết được phép bỏ qua; không tạo scaffold rỗng.

Chi tiết: [Frontend project structure](../frontend-structure/frontend-project-structure.md) và [API data flow](../frontend-structure/api-data-flow.md).

## 2. Cấu trúc feature

```text
src/features/<feature>/
├── components/
├── hooks/
├── services/
├── types/
│   ├── dto/
│   │   ├── <use-case>.dto.ts
│   │   └── index.ts
│   ├── models.ts
│   ├── errors.ts
│   └── index.ts
└── utils/
```

Chỉ tạo folder đang dùng. Type dùng qua nhiều module trong feature nằm trong `types/`; type file-local được colocate. Utility riêng nằm trong feature, utility dùng từ hai feature trở lên nằm trong `src/utils/`. Compatibility barrel và đường import thuộc cấu trúc cũ không được đưa trở lại sau migration.

## 3. DTO, OpenAPI và endpoint

- DTO request/response lấy từ `src/shared/api/generated/<domain>.schema.d.ts`.
- Feature alias DTO theo API use case; không dùng một `dto.ts` tổng hợp.
- Không viết response interface trùng Backend.
- Generated schema và `openapi/openapi.json` không sửa thủ công.
- Service kiểm tra optional/nullable trước khi tạo model hoặc lưu token.
- Endpoint chỉ nằm trong `src/shared/constants/endpoints/`; endpoint động dùng builder function.
- `npm run check:api` chỉ so sánh và không ghi file.

## 4. Logging và dữ liệu nhạy cảm

- Chỉ log trong development; test/production no-op.
- Event có scope, event, timestamp, operation ID và metadata tối thiểu.
- API log method, path không query, status, duration; không log body/header.
- Không log password, OTP, authorization, access/refresh token, Google ID token hoặc verification token.
- Mask email; bỏ full name và PII không cần thiết.

## 5. Quy tắc report

- File: `docs/Report/<feature-name>.md`, chữ thường và kebab-case.
- Chỉ ghi `[x]`, `Done` hoặc `PASS` khi đã thực hiện/chạy thành công.
- Liệt kê thay đổi theo subsystem; ghi endpoint, DTO, mapper, authorization, validation và giới hạn.
- Tính năng mock/provisional phải được đánh dấu rõ.
- Tài liệu Markdown là nguồn chuẩn; `.docx` trong `docs` chỉ là lịch sử.

## 6. Report template

````markdown
# [Feature/Task Name]

**Date:** YYYY-MM-DD
**Status:** Done / In Progress / Blocked

## Summary

[Mục tiêu và kết quả]

## Architecture & Data Flow

`page → aggregate hook → component; hook → service → DTO/model → API client → Backend`

## API & DTO

| Use case | Endpoint | DTO | Model |
|---|---|---|---|

## Logging & Data Protection

[Event, operation ID, redaction]

## Verification Results

| Command | Result |
|---|---|
| `npm run typecheck` | PASS / FAIL / NOT RUN |
| `npm run test:typecheck` | PASS / FAIL / NOT RUN |
| `npm test` | PASS / FAIL / NOT RUN |
| `npm run lint` | PASS / FAIL / NOT RUN |
| `npm run check:api` | PASS / FAIL / NOT RUN |
| `npm run build` | PASS / FAIL / NOT RUN |
| `docker build .` | PASS / FAIL / NOT RUN |

## Limitations

[Backend/service ngoài, E2E chưa chạy, warning còn lại]
````

## 7. Danh mục report

- [Authentication](./authentication.md)
- [Password](./password.md)
- [Users profile](./users-profile.md)
- [Frontend architecture refactor](./frontend-architecture-refactor.md)

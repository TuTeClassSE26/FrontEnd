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
- Service tạo payload, gọi endpoint; dùng DTO trực tiếp khi khớp và chỉ guard/map khi cần.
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
│   ├── <use-case>.types.ts
│   └── errors.ts
└── utils/
```

Chỉ tạo folder đang dùng. Ngoài Auth, type dùng chung được gom theo chức năng vào file phẳng `<use-case>.types.ts`; source/test import trực tiếp file đó và không dùng barrel. Type file-local được colocate. Utility riêng nằm trong feature, utility dùng từ hai feature trở lên nằm trong `src/utils/`.
Auth là ngoại lệ duy nhất, giữ `dto/models/controllers/sdk` do token, session, Google Identity và mapping bảo mật.

## 3. DTO, OpenAPI và endpoint

- DTO request/response lấy từ `src/shared/api/generated/<domain>.schema.d.ts`.
- Feature ngoài Auth alias DTO trong `<use-case>.types.ts`; Auth tiếp tục dùng `types/dto/*.dto.ts`.
- Không viết response interface trùng Backend.
- Generated schema và `openapi/openapi.json` không sửa thủ công.
- DTO giống hoàn toàn nhu cầu FE được dùng trực tiếp; mapper chỉ dùng khi có chuyển đổi, dữ liệu nhạy cảm hoặc runtime guard.
- OpenAPI sai `required/nullable` phải được báo để sửa từ BE; trong thời gian đó FE giữ runtime guard và không chỉnh generated schema thủ công.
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
- [Create Class integration](../class-management/Nghien_cuu_Create_Class_FE.md)

# Quy chuẩn Development Report — TuteClass Frontend

Tài liệu này chuẩn hóa report cho feature, API integration và refactor. Report phải phản ánh source thực tế, quyết định kiến trúc, contract và các lệnh verification đã chạy.

## 1. Kiến trúc chuẩn

Luồng mặc định của một feature kết nối Backend:

```text
page → component → hook → service → types → API client → Backend
```

- `page`: chỉ lắp ghép layout/feature component; không gọi Axios hoặc service.
- `component`: render UI và chuyển user event cho hook.
- `hook`: quản lý state, query/mutation, navigation và xử lý lỗi theo use case.
- `service`: chuẩn hóa request, gọi endpoint, kiểm tra DTO response và map sang domain model.
- `types`: tách DTO, model và error; public export qua barrel.
- `API client`: base URL, auth header, refresh/retry và lifecycle logging dùng chung.

## 2. Cấu trúc feature

```text
src/features/<feature>/
├── components/
├── hooks/
├── services/
└── types/
    ├── dto.ts
    ├── models.ts
    ├── errors.ts
    └── index.ts
```

Không tạo `types.ts` tổng hợp cho feature mới khi DTO, model và error có trách nhiệm khác nhau.

## 3. Quy tắc DTO và OpenAPI

- DTO request/response phải lấy từ `src/shared/api/generated/<domain>.schema.d.ts`; generated file chỉ phát hành schema aliases đang dùng, không phát hành typed paths khi API client vẫn dùng endpoint string.
- `types/dto.ts` chỉ alias/re-export generated DTO theo tên dễ dùng trong feature.
- Không viết lại response interface trùng với Backend.
- Generated file và `openapi/openapi.json` không sửa thủ công; snapshot đầy đủ được giữ làm nguồn contract dù dài hơn source thông thường.
- Service phải kiểm tra field generated `optional`/`nullable` trước khi tạo model hoặc lưu token.
- Khi contract đổi, chạy `npm run generate:api` từ Swagger live hoặc `npm run generate:api:local` từ snapshot.
- `npm run check:api` chỉ so sánh và phải phát hiện drift mà không ghi file.

## 4. Logging và dữ liệu nhạy cảm

Feature kết nối API phải dùng logger chung và tuân thủ:

- Chỉ log trong development; test và production phải no-op.
- Event gồm scope, event, timestamp, operation ID và metadata tối thiểu.
- API lifecycle chỉ ghi method, path không query, status và duration; không ghi request/response body hoặc header.
- Tuyệt đối không log password, OTP, authorization, access/refresh token, Google ID token hoặc verification token.
- Email phải mask; full name và PII không cần thiết phải loại bỏ.
- Hook nên log submit, tên field validation lỗi, success/failure và navigation; không log giá trị field nhạy cảm.

## 5. Quy tắc report

- Tên file: `docs/Report/<feature-name>.md`, chữ thường và kebab-case.
- Không đưa số thứ tự hoặc tên developer vào filename.
- Chỉ ghi `[x]`, `Done` hoặc `PASS` cho phần đã thực hiện/chạy thành công.
- Liệt kê rõ file Created, Modified và Deleted.
- Ghi endpoint, mapping, validation, authorization và giới hạn còn lại.
- Nếu Backend/service ngoài chưa sẵn sàng hoặc chưa test end-to-end, ghi trong Limitations/Blockers.

## 6. Report template

````markdown
# [Feature/Task Name]

**Developer:** [Tên Developer]  
**Date:** [YYYY-MM-DD]  
**Status:** [Done / In Progress / Blocked]

## 1. Task Summary

[Mục tiêu, lý do và phạm vi]

## 2. Implementation Checklist

- [x] Hạng mục đã hoàn tất
- [ ] Hạng mục chưa hoàn tất

## 3. Cấu trúc file

```text
src/features/<feature>/
├── components/
├── hooks/
├── services/
└── types/
    ├── dto.ts
    ├── models.ts
    ├── errors.ts
    └── index.ts
```

## 4. Files thay đổi

### Created

- `src/features/<feature>/...`

### Modified

- `src/app/router.tsx`

### Deleted

- `src/pages/...`

## 5. Architecture & Data Flow

`page → component → hook → service → types → API client → Backend`

## 6. API Integration & Business Logic

[Endpoint, DTO generated, mapper, validation, role/authorization và error mapping]

## 7. Logging & Data Protection

[Event, operation ID, redaction và PII policy]

## 8. Verification Results

| Command | Result |
|---|---|
| `npm run typecheck` | PASS / FAIL / NOT RUN |
| `npm run test:typecheck` | PASS / FAIL / NOT RUN |
| `npm test` | PASS / FAIL / NOT RUN |
| `npm run lint` | PASS / FAIL / NOT RUN |
| `npm run check:api` | PASS / FAIL / NOT RUN |
| `npm run build` | PASS / FAIL / NOT RUN |
| `docker build .` | PASS / FAIL / NOT RUN |

## 9. Limitations & Blockers

[Giới hạn hoặc phụ thuộc chưa hoàn tất]
````

## 7. Danh mục report hiện có

- [Authentication refactor](./authentication.md)
- [Password](./password.md)
- [Users profile](./users-profile.md)

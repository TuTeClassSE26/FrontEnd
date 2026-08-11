# Frontend Architecture Refactor

**Date:** 2026-08-12
**Status:** Done

## Summary

Chuẩn hóa source theo `route/page → component → hook → service → DTO/model → API client → Backend`; tách DTO theo use case, gom endpoint theo domain và loại scaffold rỗng mà không đổi contract hoặc UX.

## Thay đổi kiến trúc

- Profile, Create Class, Landing, Health và Forbidden route page đã trở thành composition-only page.
- Auth/Profile tách DTO, hook và service theo use case; barrel cũ giữ tương thích.
- Health request rời khỏi `apiClient` về Health feature.
- Notifications tách mock adapter, provisional API adapter, facade và hook theo concern.
- Classes tách flow hook, model/error và utils; vẫn không đoán Backend contract.
- Endpoint tập trung trong `shared/constants/endpoints`; routes/dashboard mapping trong shared route constants.
- Architecture test chặn page vượt tầng, endpoint literal, catch-all DTO/type và `.gitkeep` scaffold.

## DTO và luồng API

Generated schema vẫn theo domain `auth`, `users`, `health`. DTO developer sử dụng được alias theo use case tại `features/*/types/dto/`.

Ma trận đầy đủ: [API data flow](../frontend-structure/api-data-flow.md).

## Logging

Auth, Profile và Classes flow dùng logger chung với operation ID. API client chỉ ghi method/path/status/duration. Password, OTP, token, authorization, email đầy đủ và PII không được ghi log.

## Verification Results

| Command | Result |
|---|---|
| `npm run typecheck` | PASS |
| `npm run test:typecheck` | PASS |
| `npm test` | PASS — 21 files, 120 tests |
| `npm run lint` | PASS — 0 errors, 3 Fast Refresh warnings |
| `npm run check:api` | PASS |
| `npm run build` | PASS |
| `docker build .` | PASS |

Production/Docker build còn warning asset `/solution_background_2.png` được resolve runtime và `vendor-ui` lớn hơn 500 kB; không làm build thất bại.

## Limitations

- Classes vẫn mock vì Swagger chưa có contract.
- Notifications mặc định mock; API adapter chỉ provisional cho đến khi Backend công bố OpenAPI tag.
- Hai `.docx` trong `docs` được giữ nguyên làm lịch sử; Markdown là nguồn chuẩn.

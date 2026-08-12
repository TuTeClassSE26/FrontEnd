# Create Class — Frontend Integration

> Cập nhật: 12/08/2026. Create Class đã dùng Backend thật; không còn mock mode.

## Luồng người dùng

```text
GET /api/classes/create-options
→ Bước 1: tên lớp + ảnh optional
→ Bước 2: môn + khối + mô tả + settings
→ POST /api/classes/images nếu có ảnh
→ POST /api/classes
→ màn hình thành công
```

Route `/teacher/classes/new` chỉ cho Teacher. Subject và Grade lấy hoàn toàn từ `create-options`; FE không hard-code UUID hoặc grade value.

## Cấu trúc code

```text
CreateClassPage
└→ useCreateClassFlow
   ├→ useCreateClassOptions / useUploadClassImage / useCreateClass
   ├→ createClassService
   │  └→ CLASS_ENDPOINTS → apiClient → Backend
   ├→ create-class.types.ts + errors.ts
   └→ classValidation.ts + classStorage.ts
└→ CreateClassScreen
   ├→ CreateClassForm
   └→ ClassPreviewCard
```

| File | Trách nhiệm |
|---|---|
| `src/features/classes/hooks/useCreateClassFlow.tsx` | Wizard, validation, draft, upload/create, retry, lỗi, log và navigation |
| `src/features/classes/hooks/useCreateClass.ts` | React Query query/mutations |
| `src/features/classes/services/createClassService.ts` | Gọi ba endpoint, tạo payload, runtime guard và map error |
| `src/features/classes/types/create-class.types.ts` | Alias generated DTO và contract FE phẳng theo use case |
| `src/features/classes/types/errors.ts` | `CreateClassApiError` gồm status, trace ID và field errors |
| `src/features/classes/utils/classValidation.ts` | Chuẩn hóa tên, validation form/ảnh và map validation errors |
| `src/features/classes/utils/classStorage.ts` | Draft và success result trong `sessionStorage` |

## Contract dữ liệu

Generated source: `src/shared/api/generated/classes.schema.d.ts`. File này được sinh từ `openapi/openapi.json`, không sửa thủ công.

Payload tạo lớp:

```json
{
  "className": "Toán 12A1",
  "imageUrl": null,
  "subjectId": "11111111-1111-1111-1111-111111111111",
  "gradeLevel": "Grade12",
  "description": null,
  "settings": {
    "requireStudentApproval": false,
    "allowStudentLeave": true,
    "allowStudentViewGrades": false,
    "allowFeedActivity": true
  }
}
```

FE không gửi `teacherId`, `feeType`, `feeAmount`, `status` hoặc `normalizedClassName`. Hai toggle UI được đảo khi tạo payload:

- `allowStudentLeave = !preventStudentLeave`.
- `allowFeedActivity = !disableFeed`.

Request Grade dùng value từ options như `Grade12`; response/lưu trữ của BE có thể trả `"12"`. FE hiển thị label số thành “Lớp 12”; `Other` gửi nguyên `"Other"`.

Swagger hiện đánh dấu optional một số field thực tế bắt buộc. FE vẫn alias generated DTO nguyên trạng, sau đó service kiểm tra runtime trước khi tạo model hoặc lưu success result.

## Validation, ảnh và draft

- Tên: bắt buộc, Unicode NFC, trim/gộp khoảng trắng, tối đa 255 ký tự.
- Ảnh: optional; JPEG/PNG/WebP, tối đa 5 MB; multipart field là `file`.
- Môn và khối: phải tồn tại trong options mới nhất.
- Mô tả: optional, tối đa 2.000 ký tự.
- Object URL của preview được thu hồi khi thay ảnh hoặc unmount.
- Draft lưu step, text, selections, settings và uploaded URL; không lưu `File`.
- Nếu upload thành công nhưng create lỗi, retry dùng lại URL và không upload lần hai.
- Success result được lưu trong phiên để khôi phục màn hình thành công sau refresh.

Storage keys:

- `tuteclass.classes.create.draft`.
- `tuteclass.classes.create.last-created`.

## Xử lý lỗi

| Status | Hành vi FE |
|---|---|
| `400` | Map `errors` về field, không phân biệt PascalCase/camelCase |
| `401` | Báo phiên đăng nhập hết hạn |
| `403` | Báo tài khoản không có quyền tạo lớp |
| `404` | Xóa Subject đã chọn và refetch options |
| `409` | Gắn “Bạn đã có một lớp với tên này” vào `className` |
| `500`/network | Giữ form, cho retry và hiển thị trace ID nếu đọc được |

Trace ID ưu tiên từ JSON, sau đó thử đọc `X-Trace-Id`. Logger chỉ ghi operation ID, step, tên field lỗi, status và kết quả; không ghi JWT, body, file hoặc PII.

## Verification Results

| Command | Result |
|---|---|
| `npm run typecheck` | PASS |
| `npm run test:typecheck` | PASS |
| `npm test` | PASS — 22 files, 140 tests |
| `npm run lint` | PASS — 0 errors, 3 Fast Refresh warnings |
| `npm run check:api` | PASS |
| `npm run build` | PASS |
| `docker build .` | PASS |

Classes tests bảo vệ generator, endpoint/payload, multipart, runtime guards, validation, wizard, draft, success restore, retry không upload lại, HTTP errors và Teacher guard.

# Create Class — Hướng dẫn Frontend

> Phạm vi: route `/teacher/classes/new`. Tài liệu này mô tả source FE đang chạy, là tài liệu bắt buộc đọc trước khi sửa Create Class.

## 1. Luồng và quyền truy cập

Chỉ tài khoản có role `teacher` đi qua Teacher guard mới vào được trang.

```text
Route /teacher/classes/new
→ CreateClassPage
→ useCreateClassFlow
→ React Query hooks
→ createClassService
→ apiClient (tự gắn Bearer token, refresh/retry và log transport)
→ Backend
```

Luồng màn hình gồm hai bước:

1. Nhập tên lớp và ảnh lớp (không bắt buộc).
2. Chọn môn, khối, mô tả và bốn cài đặt; submit sẽ upload ảnh trước (nếu có), sau đó tạo lớp.

Không component nào được gọi Axios, storage hoặc endpoint trực tiếp. `CreateClassPage` chỉ ghép hook với screen.

## 2. Endpoint và contract đang dùng

Tất cả request cần Teacher JWT. URL phải lấy từ `CLASS_ENDPOINTS` trong `src/shared/constants/endpoints/classes.endpoints.ts`; không viết chuỗi `/api/...` trong feature.

| Mục đích | Method / endpoint | Request | Response FE sử dụng |
| --- | --- | --- | --- |
| Tải danh mục | `GET /api/classes/create-options` | Không body | `subjects[]`, `gradeLevels[]` |
| Upload ảnh | `POST /api/classes/images` | `multipart/form-data`, duy nhất field `file` | `{ imageUrl }` |
| Tạo lớp | `POST /api/classes` | JSON bên dưới | Lớp vừa tạo |

`studentOverview` và `join` cũng có trong `CLASS_ENDPOINTS`, nhưng **không thuộc Create Class**. Không thêm chúng vào service/hook Create Class.

### Create options

```json
{
  "subjects": [{ "subjectId": "uuid", "subjectName": "Toán" }],
  "gradeLevels": [{ "value": "Grade12", "label": "12" }]
}
```

- `subjectId` và `gradeLevel` phải lấy từ response này; không hard-code UUID hoặc danh sách grade.
- Payload gửi `Grade12`; response/lưu DB có thể trả grade số như `"12"`. UI hiển thị số là `Lớp 12`.
- Service runtime-guard các field bắt buộc vì Swagger hiện có thể sinh chúng dạng optional.

### Upload ảnh

```text
FormData.append('file', file)
```

- Cho phép JPEG/JPG, PNG, WebP; từ 10 KB đến tối đa 5 MB. FE chỉ preview/upload ảnh mà trình duyệt giải mã được; không chọn ảnh vẫn gửi `imageUrl: null`.
- Không tự đặt `Content-Type`: browser/Axios phải tự thêm multipart boundary.
- Sau khi upload thành công, dùng nguyên `imageUrl` Backend trả về làm `imageUrl` trong request tạo lớp.

### Payload tạo lớp

```json
{
  "className": "Toán 12A1",
  "imageUrl": "/uploads/classes/abc.jpg",
  "subjectId": "uuid-từ-create-options",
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

- `imageUrl` và `description` gửi `null` khi không có giá trị.
- Không gửi field do Backend quản lý: `teacherId`, `status`, `feeType`, `feeAmount`, `normalizedClassName`.
- Hai toggle UI có nghĩa phủ định phải map chính xác:

```ts
allowStudentLeave = !preventStudentLeave;
allowFeedActivity = !disableFeed;
```

## 3. Cấu trúc source

```text
src/features/classes/
├── components/
│   ├── CreateClassScreen.tsx       # UI screen/success state
│   ├── CreateClassForm.tsx         # form hai bước
│   ├── ClassPreviewCard.tsx         # preview UI
│   └── CreateClassScreen.css        # CSS chỉ của feature
├── hooks/
│   ├── useCreateClass.ts            # React Query query/mutations
│   └── useCreateClassFlow.tsx       # state, submit, error, navigation
├── services/createClassService.ts   # 3 API operations + mapper/guard
├── types/
│   ├── create-class.types.ts        # DTO alias, UI model, controller
│   └── errors.ts                    # CreateClassApiError runtime
└── utils/
    ├── classValidation.ts           # normalize/validate/map field error
    └── classStorage.ts              # session draft và success result
```

- DTO alias bắt buộc lấy từ `src/shared/api/generated/classes.schema.d.ts`. Không viết lại interface request/response Backend.
- Vì Classes là feature ngoài Auth, types giữ phẳng: chỉ `<use-case>.types.ts` và `errors.ts`; không tạo `dto/`, `models/`, `controllers/` hay `types/index.ts`.
- Nếu Backend thay contract, cập nhật Swagger snapshot/generator trước, sau đó sửa alias, mapper runtime guard, service và test. Không sửa `*.schema.d.ts` thủ công.

## 4. State, retry và lỗi

- Draft dùng `sessionStorage` key `tuteclass.classes.create.draft`; lưu step, text, selection, settings và `uploadedImageUrl`; **không lưu `File`**. Reload sau khi chưa upload ảnh phải chọn lại file.
- Success result dùng `tuteclass.classes.create.last-created` để giữ màn hình thành công sau refresh.
- Nếu upload xong nhưng `POST /api/classes` lỗi, `uploadedImageUrl` được giữ trong draft. Retry chỉ gọi create, không upload lại. Chọn ảnh mới sẽ xóa URL cũ khỏi state.
- Thay đổi options khiến subject/grade trong draft không còn hợp lệ: hook xóa selection đó.
- `400`: map `errors` về field, không phân biệt casing/PascalCase. `404`: xóa subject và tải lại options. `409`: lỗi `className` “Bạn đã có một lớp với tên này”. `401/403`: báo theo status dù body rỗng. Network/5xx: giữ draft để retry.
- `traceId` lấy từ body trước, sau đó best-effort từ header `X-Trace-Id`; CORS có thể chưa expose header này.

## 5. Quy tắc khi chỉnh sửa

1. Chỉnh business flow/điều hướng/submit ở `useCreateClassFlow`, không đưa vào component.
2. Chỉnh request, response guard hoặc HTTP error ở `createClassService`; mọi response ngoài generated DTO phải được kiểm tra runtime trước khi thành model FE.
3. Chỉnh validation/normalization ở `classValidation.ts`; tên lớp chuẩn hóa NFC, trim và gộp khoảng trắng, tối đa 255 ký tự; mô tả tối đa 2.000 ký tự.
4. Logger chỉ ghi operation ID, action, step, field lỗi và status. Không log request body, token, file, URL ảnh riêng tư hay PII.
5. Mọi thay đổi endpoint/payload/mapper/storage phải cập nhật test trong `tests/features/classes/` và `tests/pages/teacher/CreateClassPage.test.tsx`.

## 6. Checklist trước khi tạo PR

- [ ] Subject/grade vẫn lấy từ `create-options`.
- [ ] Multipart vẫn dùng field `file`, không tự set `Content-Type`.
- [ ] Settings inversion và nullable `imageUrl`/`description` đúng payload.
- [ ] Retry sau upload không upload lại.
- [ ] Không thêm DTO Backend viết tay hoặc endpoint literal ngoài registry.
- [ ] Chạy `npm run typecheck`, `npm run test:typecheck`, `npm test`, `npm run lint`, `npm run check:api`, `npm run build`.

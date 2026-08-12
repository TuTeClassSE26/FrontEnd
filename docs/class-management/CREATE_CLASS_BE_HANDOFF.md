# Create Class — Đối chiếu contract Backend

> Trạng thái 12/08/2026: FE đã tích hợp theo contract BE hiện tại.

## Đã có

- Mọi endpoint yêu cầu Teacher JWT.
- `GET /api/classes/create-options`: trả Subject Active và Grade options.
- `POST /api/classes/images`: nhận `multipart/form-data`, field `file`.
- `POST /api/classes`: tạo lớp; duplicate trong phạm vi từng Teacher trả `409`.
- Request Grade dùng `Grade6`–`Grade12`, `University`, `College`, `Other`.
- Response/lưu DB của Grade 6–12 trả chuỗi số, ví dụ `"12"`.

## Contract FE đang dùng

```http
GET /api/classes/create-options
Authorization: Bearer <teacher-jwt>
```

```json
{
  "subjects": [
    { "subjectId": "11111111-1111-1111-1111-111111111111", "subjectName": "Toán" }
  ],
  "gradeLevels": [
    { "value": "Grade12", "label": "12" },
    { "value": "Other", "label": "Khác" }
  ]
}
```

```http
POST /api/classes/images
Authorization: Bearer <teacher-jwt>
Content-Type: multipart/form-data
```

```text
file=<JPEG|PNG|WebP, tối đa 5 MB>
```

```json
{ "imageUrl": "/uploads/classes/class.webp" }
```

```http
POST /api/classes
Authorization: Bearer <teacher-jwt>
Content-Type: application/json
```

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

## Quy tắc đã thống nhất

- Tên lớp trùng chỉ bị chặn trong phạm vi cùng một Teacher; hai Teacher khác nhau được đặt tên giống nhau.
- So sánh duplicate chuẩn hóa khoảng trắng và không phân biệt hoa/thường.
- Upload ảnh trước; URL trả về được dùng nguyên trong request tạo lớp.
- Subject/Grade luôn lấy từ `create-options`; FE không hard-code ID hoặc enum.
- FE không gửi field do BE quản lý như `teacherId`, `status` hoặc `normalizedClassName`.

## Điểm Swagger/CORS chưa phản ánh đầy đủ

- Một số response field bắt buộc vẫn được Swagger sinh thành optional/nullable.
- Custom error có thể chứa `errors` và `traceId` nhưng generated `ProblemDetails` chưa khai báo tường minh.
- `X-Trace-Id` chưa được CORS expose ổn định.

FE hiện xử lý các điểm này bằng runtime guard, đọc error body dưới dạng `unknown` và dùng header trace ID theo best effort; không sửa generated schema thủ công.

## Tiêu chí đối chiếu

- Endpoint, JSON field và multipart field `file` giữ tương thích với ví dụ trên.
- Request `Grade12` và response `"12"` không bị đổi ngầm.
- Duplicate cùng Teacher trả `409`; khác Teacher vẫn tạo được.
- Validation/error tiếp tục trả đúng HTTP status kể cả khi body rỗng.

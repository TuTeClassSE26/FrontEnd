# Create Class — Đối chiếu contract Backend & Luồng xử lý

> Trạng thái 13/08/2026: FE đã hoàn thành tích hợp luồng Tạo lớp học mới và Mã mời tham gia lớp học (`/api/classes/{classId}/invitations`) theo đúng contract Backend.

---

## 1. Danh sách Endpoints & Contracts FE đang sử dụng

### 1.1 Tải danh mục tùy chọn tạo lớp
```http
GET /api/classes/create-options
Authorization: Bearer <teacher-jwt>
```

**Response `200 OK`**:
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

---

### 1.2 Upload ảnh lớp học (Multipart)
```http
POST /api/classes/images
Authorization: Bearer <teacher-jwt>
Content-Type: multipart/form-data
```

**Payload**:
`file=<JPEG|PNG|WebP, tối đa 5 MB>`

**Response `200 OK`**:
```json
{
  "imageUrl": "/uploads/classes/class.webp"
}
```

---

### 1.3 Tạo mới lớp học
```http
POST /api/classes
Authorization: Bearer <teacher-jwt>
Content-Type: application/json
```

**Request Body**:
```json
{
  "className": "Toán 12A1",
  "imageUrl": "/uploads/classes/class.webp",
  "subjectId": "11111111-1111-1111-1111-111111111111",
  "gradeLevel": "Grade12",
  "description": "Lớp ôn thi THPT Quốc gia",
  "settings": {
    "requireStudentApproval": false,
    "allowStudentLeave": true,
    "allowStudentViewGrades": false,
    "allowFeedActivity": true
  }
}
```

**Response `201 Created`**:
```json
{
  "classId": "22222222-2222-2222-2222-222222222222",
  "className": "Toán 12A1",
  "imageUrl": "/uploads/classes/class.webp",
  "subject": {
    "subjectId": "11111111-1111-1111-1111-111111111111",
    "subjectName": "Toán"
  },
  "gradeLevel": "12",
  "description": "Lớp ôn thi THPT Quốc gia",
  "status": "Active",
  "settings": {
    "requireStudentApproval": false,
    "allowStudentLeave": true,
    "allowStudentViewGrades": false,
    "allowFeedActivity": true
  },
  "createdAt": "2026-08-13T01:28:32.000Z"
}
```

---

### 1.4 Sinh mã/link mời tham gia lớp học
```http
POST /api/classes/{classId}/invitations
Authorization: Bearer <teacher-jwt>
Content-Type: application/json
```

**Request Body**:
```json
{
  "maxUses": 10,
  "expiresAt": "2026-09-12T23:59:59.999Z"
}
```
*Lưu ý:* `maxUses` nhận `null` (không giới hạn lượt dùng) hoặc số nguyên dương. `expiresAt` nhận `null` (không hết hạn) hoặc ISO 8601 string.

**Response `201 Created`**:
```json
{
  "invitationId": "33333333-3333-3333-3333-333333333333",
  "classId": "22222222-2222-2222-2222-222222222222",
  "inviteCode": "92898074",
  "inviteToken": "RonWpgA-fFZVC3Ssg3-Ry6F3tPfIAf07hcQtjqgYR2Xz2F1nvpO0U485",
  "inviteLink": "http://localhost:8081/join-class?token=RonWpgA-fFZVC3Ssg3-Ry6F3tPfIAf07hcQtjqgYR2Xz2F1nvpO0U485",
  "maxUses": 10,
  "usedCount": 0,
  "expiresAt": null,
  "isActive": true,
  "createdByUserId": "11111111-1111-1111-1111-111111111111",
  "createdAt": "2026-08-13T01:28:32.000Z"
}
```

---

## 2. Luồng xử lý dữ liệu (Business Logic & Flow)

### 2.1 Luồng tuần tự Submit Tạo lớp & Mã mời
```text
Teacher submit form
  │
  ├──► [1] Validate Client-side (className, subjectId, gradeLevel)
  │
  ├──► [2] Upload ảnh (nếu có File mới): POST /api/classes/images
  │      └── Nhận uploadedImageUrl
  │
  ├──► [3] Gọi API tạo lớp: POST /api/classes
  │      └── Nhận createdClass (chứa classId)
  │
  ├──► [4] Gọi API tạo mã mời: POST /api/classes/{classId}/invitations
  │      └── Payload: { maxUses: values.maxUses, expiresAt: values.expiresAt }
  │      └── Nhận createdInvitation (chứa inviteCode & inviteLink)
  │
  └──► [5] Cập nhật State Success & Xóa Draft
         ├── Lưu lastCreatedClass & lastCreatedInvitation vào sessionStorage
         └── Clear draft tuteclass.classes.create.draft
```

---

### 2.2 Quản lý Draft & State Persistence (`sessionStorage`)
- **`tuteclass.classes.create.draft`**: Lưu tạm dữ liệu Form và Bước hiện tại mỗi khi giáo viên nhập thông tin. Tự động khôi phục khi F5/refresh trang.
- **Loại bỏ thuộc tính hỏng**: Khi khôi phục draft, nếu `subjectId` hoặc `gradeLevel` không còn nằm trong danh mục `create-options` trả về từ Backend, trường đó sẽ tự động đặt lại rỗng (`""`).
- **`tuteclass.classes.create.last-created` & `last-invitation`**: Lưu kết quả tạo thành công gần nhất để khôi phục giao diện màn hình kết quả sau khi F5.

---

### 2.3 Xử lý lỗi API & Cơ chế Fallback (Error Mapping)

| HTTP Status | Nguyên nhân | Hành vi xử lý trên FE |
| :--- | :--- | :--- |
| **`409 Conflict`** | Tên lớp đã tồn tại (duplicate cùng Teacher) | Đặt lỗi `className: "Bạn đã có một lớp với tên này."`, tự động chuyển màn hình về **Bước 1**. |
| **`400 Bad Request`** | Lỗi Validation từ Backend | Đọc `fieldErrors` (không phân biệt hoa/thường). Nếu có lỗi ở thông tin Bước 1 (tên, môn, khối), tự động quay về **Bước 1**. |
| **`404 Not Found`** | Môn học chọn bị xóa/không tồn tại trên BE | Đặt lỗi `subjectId`, tự động quay về **Bước 1**, xóa giá trị `subjectId` và tự động `refetchOptions()`. |
| **`401 Unauthorized`** | Token hết hạn / Chưa đăng nhập | Hiển thị thông báo *"Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."* kèm mã `traceId`. |
| **`403 Forbidden`** | Tài khoản không có quyền Teacher | Hiển thị thông báo *"Tài khoản của bạn không có quyền tạo lớp."* kèm mã `traceId`. |
| **`500 Internal Error`**| Máy chủ gặp sự cố | Giữ nguyên URL ảnh đã upload trước đó (không upload lại khi Retry submit). |

---

## 3. Hệ thống Ghi nhật ký (Logger & Transport Trace Log)

FE tích hợp module `createLogger('classes:create')` kết hợp cùng `apiClient` để theo dõi và ghi vết toàn bộ quá trình thực thi:

### 3.1 Cấu trúc Log theo từng mã vận hành (`operationId`)
Mỗi lần khởi chạy luồng submit sẽ sinh một mã `operationId` duy nhất (ví dụ: `op-1786557307181`):

```json
// Log khởi tạo luồng submit
{
  "level": "info",
  "category": "classes:create",
  "event": "start",
  "operationId": "op-1786557307181",
  "details": {
    "className": "Toán 10C6",
    "subjectId": "11111111-1111-1111-1111-111111111111",
    "gradeLevel": "Grade10",
    "hasImageFile": true,
    "maxUses": 10,
    "expiresAt": null
  }
}
```

```json
// Log upload ảnh hoàn tất
{
  "level": "info",
  "category": "classes:create",
  "event": "upload_image",
  "operationId": "op-1786557307181",
  "details": {
    "fileName": "class-banner.png",
    "size": 245120,
    "imageUrl": "/uploads/classes/class.webp"
  }
}
```

```json
// Log tạo mã mời thành công
{
  "level": "info",
  "category": "classes:create",
  "event": "create_invitation",
  "operationId": "op-1786557307181",
  "details": {
    "classId": "22222222-2222-2222-2222-222222222222",
    "invitationId": "33333333-3333-3333-3333-333333333333",
    "inviteCode": "92898074"
  }
}
```

```json
// Log kết quả thành công toàn bộ luồng
{
  "level": "info",
  "category": "classes:create",
  "event": "success",
  "operationId": "op-1786557307181",
  "details": {
    "classId": "22222222-2222-2222-2222-222222222222"
  }
}
```

```json
// Log khi gặp sự cố thất bại
{
  "level": "error",
  "category": "classes:create",
  "event": "failed",
  "operationId": "op-1786557307181",
  "details": {
    "status": 409,
    "error": {
      "message": "Bạn đã có một lớp với tên này.",
      "traceId": "0HN123456789A"
    }
  }
}
```

### 3.2 Transport Logs & Trace ID Integration
- Mọi request HTTP đều ghi vết transport `[HTTP] POST /api/classes`.
- Header `X-Trace-Id` được trích xuất và đính kèm vào thông báo cho người dùng và log theo dõi nhằm phục vụ tra cứu sự cố phía Backend.

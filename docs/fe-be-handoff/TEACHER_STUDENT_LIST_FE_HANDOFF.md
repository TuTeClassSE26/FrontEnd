# Teacher Student List — FE handoff

**Owner (FE):** Huân · **Consumer (BE):** Kiệt  
**Scope:** Teacher chọn một lớp của mình rồi xem danh sách học viên của lớp đó.

## FE hiện có

```text
Teacher Overview drawer “Lớp của tôi”
  → chọn lớp
  → /teacher/students?classId=<uuid>
  → GET /api/classes/{classId}/students
  → bảng học viên, tìm kiếm, lọc trạng thái, phân trang
```

- Route Student List: `/teacher/students?classId=<uuid>`.
- `classId` là bắt buộc. Thiếu hoặc sai định dạng thì FE không gọi API và hiển thị trạng thái “Chưa chọn lớp học”.
- Search debounce 300 ms; đổi search/filter sẽ quay về trang 1.
- Filter FE gửi đúng enum Backend: `Active`, `Left`, `Removed`; “Tất cả” không gửi `status`.
- Các cột chuyên cần, điểm, bài tập, học phí và AI hiển thị “Chưa có dữ liệu” vì contract hiện trả `{ "available": false }`.
- Nút thêm học viên, import Excel và AI hiện disabled, không gọi API.

## API FE đang dùng — đã có Backend

```http
GET /api/classes/{classId}/students?q=&status=&page=1&pageSize=20
Authorization: Bearer <teacher-jwt>
```

### Query parameters

| Query | Type | Default | FE sử dụng |
|---|---|---|---|
| `q` | string? | — | Tìm theo tên hoặc mã học viên; FE debounce 300 ms |
| `status` | string? | all | Chỉ gửi `Active`, `Left` hoặc `Removed`; “Tất cả” không gửi field này |
| `page` | int | `1` | 1-based |
| `pageSize` | int | `20` | FE hiện gửi `20` |

### Response `200` FE đang đọc

```json
{
  "classId": "55555555-5555-5555-5555-555555555501",
  "className": "Lớp Toán 9A",
  "summary": {
    "totalStudents": 2,
    "activeCount": 2,
    "inactiveCount": 0,
    "avgAttendance": { "available": false },
    "avgScore": { "available": false }
  },
  "items": [
    {
      "studentId": "22222222-2222-2222-2222-222222222202",
      "fullName": "Nguyễn Minh Anh",
      "email": "student1@tuteclass.local",
      "avatarUrl": null,
      "enrollmentStatus": "Active",
      "joinedAt": "2026-08-01T00:00:00Z",
      "metrics": {
        "attendance": { "available": false },
        "score": { "available": false },
        "homework": { "available": false },
        "fee": { "available": false },
        "insight": { "available": false }
      }
    }
  ],
  "page": 1,
  "pageSize": 20,
  "totalCount": 2
}
```

| Field | FE dùng để làm gì |
|---|---|
| `classId`, `className` | Header trang và kiểm tra response đúng lớp đang yêu cầu |
| `summary.totalStudents`, `activeCount`, `inactiveCount` | Ba KPI lớp |
| `summary.avgAttendance`, `summary.avgScore` | Chỉ nhận stub `{ "available": false }`, FE hiển thị “Chưa có dữ liệu” |
| `items[].studentId` | React key của hàng học viên |
| `fullName`, `email`, `avatarUrl` | Thông tin học viên; không có avatar thì FE tạo initials từ tên |
| `enrollmentStatus` | `Active` → Đang học; `Left` → Đã rời lớp; `Removed` → Đã bị xóa |
| `joinedAt` | Ngày tham gia, ISO-8601 UTC |
| `metrics.*` | Hiện đều là stub `{ "available": false }`; FE không đọc thêm field nào |
| `page`, `pageSize`, `totalCount` | Phân trang; FE dùng **`totalCount`**, không dùng `summary.totalStudents` |

FE đã tích hợp endpoint này và kiểm tra runtime các field bắt buộc/nullable trước khi hiển thị.

| Tình huống | FE xử lý |
|---|---|
| `200` | Hiển thị header lớp, KPI và bảng học viên |
| `401` | Theo cơ chế session/refresh chung của FE |
| `403` / `404` | Hiển thị lỗi, không tự retry |
| Network / `5xx` | Giữ UI và cho người dùng bấm thử lại |

## Backend cần bổ sung — danh sách lớp của Teacher

Drawer “Lớp của tôi” trên Teacher Overview hiện dùng dữ liệu demo. FE chưa thể lấy `classId` thật để đi tới Student List, vì Backend chưa có endpoint trả danh sách lớp thuộc giáo viên đang đăng nhập.

```http
GET /api/classes/mine
Authorization: Bearer <teacher-jwt>
```

### Quy tắc bắt buộc

- Lấy Teacher từ JWT, không nhận `teacherId` từ FE.
- Chỉ trả lớp của Teacher hiện tại, chưa soft-delete.
- Không có lớp: trả `200` với `[]`.
- `401`: token thiếu/không hợp lệ; `403`: user không có role Teacher.
- Thêm endpoint và schema vào Swagger/OpenAPI để FE sinh types, không gửi DTO viết tay qua chat.

### Response `200` tối thiểu

```json
[
  {
    "classId": "55555555-5555-5555-5555-555555555501",
    "className": "Lớp Toán 9A",
    "studentCount": 2,
    "imageUrl": null
  }
]
```

| Field | Bắt buộc | FE dùng để làm gì |
|---|---|---|
| `classId` | Có | Điều hướng `/teacher/students?classId=<classId>` |
| `className` | Có | Tên thẻ lớp trong drawer |
| `studentCount` | Có | Số học viên trên thẻ lớp |
| `imageUrl` | Không | Ảnh lớp nếu UI sử dụng; `null` hợp lệ |

## Sau khi Backend hoàn tất

1. BE cập nhật Swagger có `GET /api/classes/mine` và response trên.
2. FE cập nhật OpenAPI generated types, thay demo drawer bằng API thật.
3. Khi Teacher chọn lớp, FE điều hướng sang Student List với `classId` từ response.
4. Kiểm tra Teacher chỉ nhìn thấy lớp mình sở hữu và Student List của lớp đó.

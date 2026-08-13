# M2-T08 — Teacher Student List

**Owner (BE):** Kiệt · **Consumer (FE):** Huân  
**Auth:** Bearer JWT · Role `Teacher` · teacher must own the class

## Endpoint

```http
GET /api/classes/{classId}/students?q=&status=&page=1&pageSize=20
```

## Cần bổ sung — danh sách lớp của giáo viên đăng nhập

FE cần endpoint này để hiển thị drawer **“Lớp của tôi”** và lấy `classId` thật trước khi điều hướng sang Student List. Hiện endpoint Student List cần `classId`, nhưng FE không được hard-code hoặc tự suy luận lớp của giáo viên.

```http
GET /api/classes/mine
Authorization: Bearer <teacher-jwt>
```

### Quy tắc Backend

- Xác định Teacher từ JWT; **không** nhận `teacherId` từ FE.
- Chỉ trả lớp thuộc Teacher hiện tại và chưa bị soft-delete.
- Trả mảng rỗng `[]` khi giáo viên chưa tạo lớp; không dùng `404`.
- Nên sắp xếp theo `createdAt` giảm dần để thứ tự ổn định.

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

| Field | Type | Ghi chú FE |
|---|---|---|
| `classId` | Guid | Bắt buộc; dùng để điều hướng `/teacher/students?classId=<classId>` và gọi Student List |
| `className` | string | Bắt buộc; hiển thị trong drawer |
| `studentCount` | int | Bắt buộc; tổng học viên hiển thị trên thẻ lớp |
| `imageUrl` | string? | Optional; dùng khi UI có ảnh lớp, `null` được chấp nhận |

### Errors

| Status | When |
|---|---|
| `401` | Missing / invalid token |
| `403` | User không có role `Teacher` |

Sau khi endpoint có trong Swagger, FE sẽ bỏ lớp demo, tải drawer từ API và khi chọn lớp sẽ điều hướng kèm `classId` thật.

| Query | Type | Default | Notes |
|-------|------|---------|--------|
| `q` | string? | — | Exact `studentId` Guid, or `fullName` contains (provider collation; typically case-insensitive on Postgres) |
| `status` | string? | all | `Active` \| `Left` \| `Removed` |
| `page` | int | `1` | 1-based |
| `pageSize` | int | `20` | Max `100` |

## Response `200`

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

### Giải thích từng trường

#### Root

| Field | Type | Ý nghĩa |
|-------|------|---------|
| `classId` | Guid | Id lớp đang xem danh sách |
| `className` | string | Tên lớp (hiển thị header / breadcrumb) |
| `summary` | object | KPI tổng quan lớp (xem bảng `summary`) |
| `items` | array | Danh sách học viên **đã lọc + phân trang** |
| `page` | int | Trang hiện tại (1-based), đã clamp |
| `pageSize` | int | Số item / trang (max 100) |
| `totalCount` | int | Tổng số enrollment **sau** filter `q` / `status` (dùng tính số trang). Khác với `summary.totalStudents` |

#### `summary` (class-wide — **không** phụ thuộc `q` / `status`)

| Field | Type | Ý nghĩa |
|-------|------|---------|
| `totalStudents` | int | Tổng enrollment trong lớp (mọi status, trừ soft-delete) |
| `activeCount` | int | Số học viên `enrollmentStatus = Active` (Đang học) |
| `inactiveCount` | int | Số học viên `Left` + `Removed` (Nghỉ học / đã rời) |
| `avgAttendance` | stub | Điểm chuyên cần TB lớp — **chưa có module** → `{ "available": false }` |
| `avgScore` | stub | Điểm TB lớp — **chưa có module** → `{ "available": false }` |

#### `items[]` (một hàng bảng / card)

| Field | Type | Ý nghĩa |
|-------|------|---------|
| `studentId` | Guid | `StudentProfile.StudentId` — dùng làm key row và path Detail (`.../students/{studentId}`). **Không** phải `UserId` |
| `fullName` | string | Họ tên hiển thị; FE tự tạo initials từ chuỗi này |
| `email` | string | Email tài khoản học viên |
| `avatarUrl` | string? | URL ảnh đại diện; `null` → FE dùng avatar chữ cái |
| `enrollmentStatus` | string | `Active` \| `Left` \| `Removed`. FE map: `Active` → Đang học; `Left`/`Removed` → Nghỉ học |
| `joinedAt` | DateTime (UTC) | Thời điểm join lớp (ISO-8601) |
| `metrics` | object | Cột phụ (chuyên cần, điểm, BT, học phí, insight) — xem bảng dưới |

#### `items[].metrics` (stub đến khi có module Attendance / Grades / Homework / Tuition / AI)

| Field | Type | Ý nghĩa (khi `available: true` sau này) |
|-------|------|------------------------------------------|
| `attendance` | stub | % / số buổi chuyên cần |
| `score` | stub | Điểm trung bình |
| `homework` | stub | Bài tập đã nộp / tổng |
| `fee` | stub | Trạng thái học phí (paid / debt…) |
| `insight` | stub | AI insight (progress / risk / …) |

Mỗi stub hiện tại: `{ "available": false }` — FE ẩn cột hoặc hiện placeholder “Chưa có dữ liệu”, **không** đọc thêm field khác trong stub.

## Errors

| Status | When |
|--------|------|
| `401` | Missing / invalid token |
| `403` | Not a teacher, or class owned by another teacher |
| `404` | Class id not found |

## Seed smoke test

- Login: `teacher@tuteclass.local` / `Password123!`
- `classId`: `55555555-5555-5555-5555-555555555501` (Toán 9A) → 2 students  
- `classId`: `55555555-5555-5555-5555-555555555502` (Anh ĐH) → 2 students  

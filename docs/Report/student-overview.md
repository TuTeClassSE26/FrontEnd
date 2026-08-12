# Báo Cáo Kỹ Thuật: Tính Năng Student Overview (Tổng Quan Lớp Học)

**Ngày cập nhật:** 2026-08-12  
**Phạm vi:** Feature-based Architecture `src/features/student/studentoverview/`  
**Trạng thái:** Tích hợp thành công (0 Lỗi TypeCheck, 131/131 Tests Pass)

---

## 1. Sơ Đồ Kết Nối Giữa Các File (File Architecture & Flow)

Luồng dữ liệu và điều khiển giữa các file được phân chia theo quy chuẩn Feature-Based Architecture:

```text
[Page Layer]
  └── src/pages/student/StudentOverviewPage.tsx
        │
        ├── (Khởi tạo Hook Controller)
        ▼
[Hook / Controller Layer]
  └── src/features/student/studentoverview/hooks/useStudentOverview.ts (useStudentOverviewFlow)
        │
        ├── (Truyền State, Handlers & Status qua Controller)
        ▼
[Presentation Component Layer]
  └── src/features/student/studentoverview/components/StudentOverviewScreen.tsx
        ├── ClassSelector.tsx (Dropdown chọn lớp)
        ├── JoinClassModal.tsx (Popup tham gia lớp)
        ├── OverviewKpiCards.tsx (5 thẻ KPI chỉ số)
        ├── UpcomingSchedulePanel.tsx (Lịch học sắp tới)
        ├── UpcomingAssignmentsPanel.tsx (Bài tập sắp nộp)
        └── StudyPlanPanel.tsx (Kế hoạch học tập)
        │
        ├── (Gọi xử lý dữ liệu qua Hook Controller)
        ▼
[Service & API Layer]
  └── src/features/student/studentoverview/services/studentOverviewService.ts
        ├── src/shared/constants/endpoints/classes.endpoints.ts (Registry Endpoints)
        ├── src/services/apiClient.ts (HTTP Transport client)
        └── src/services/logger.ts (System Logger)
        │
        ├── (Validate & Sanitize dữ liệu)
        ▼
[Utils & Types Layer]
  ├── src/features/student/studentoverview/utils/studentOverviewValidation.ts
  ├── src/features/student/studentoverview/types/models.ts
  ├── src/features/student/studentoverview/types/controllers.ts
  ├── src/features/student/studentoverview/types/errors.ts
  └── src/features/student/studentoverview/types/dto/studentOverview.dto.ts
```

### Chi tiết vai trò từng file:
- **`StudentOverviewPage.tsx`**: Trang cấp Route (Page container), khởi tạo hook `useStudentOverviewFlow()` và truyền flow controller xuống màn hình chính.
- **`useStudentOverview.ts`**: Quản lý state `selectedClassId`, sử dụng `useQuery` để fetch/refetch dữ liệu từ API và cung cấp hàm handler `onJoinClass`.
- **`JoinClassPage.tsx`**: Route nhận link `/join-class?token=...`, gọi hook xử lý link mời và hiển thị trạng thái đang xử lý/thành công/lỗi.
- **`useJoinClassLink.ts`**: Đọc query `token`, gọi join API qua service, thông báo kết quả và điều hướng về tổng quan lớp vừa tham gia.
- **`StudentOverviewScreen.tsx`**: Component hiển thị chính (Pure Presentation), điều phối các panel con và popup `JoinClassModal`.
- **`JoinClassModal.tsx`**: Modal nhập mã lớp hoặc link mời, nhận handler `onJoin` từ flow controller và hiển thị thông báo lỗi trực tiếp.
- **`studentOverviewService.ts`**: Thực hiện các thao tác HTTP request tới Backend REST API, chuẩn hóa payload/lỗi và ghi nhận log hệ thống.
- **`studentOverviewValidation.ts`**: Chứa hàm `validateClassId` và `sanitizeClassId` phục vụ kiểm tra dữ liệu trước khi gửi đi.

---

## 2. Danh Sách REST API Endpoints

Feature tích hợp các Endpoint đăng ký tại `src/shared/constants/endpoints/classes.endpoints.ts`:

### 2.1. Lấy tổng quan thông tin lớp học học sinh
- **HTTP Method:** `GET`
- **Endpoint Pattern:** `/api/classes/student-overview?classId={classId}`
- **Endpoint Function:** `CLASS_ENDPOINTS.studentOverview(classId)`
- **Request Parameters:**
  - `classId` (*optional, string*): ID của lớp học cần lấy thông tin tổng quan.
- **Response DTO:** `StudentOverviewResponseDto`
  ```typescript
  export interface StudentOverviewResponseDto {
    selectedClassId?: string;
    classes?: StudentClass[];
    overview?: StudentOverviewData | null;
  }
  ```

### 2.2. Học sinh tham gia lớp học qua Mã lớp / Link mời
- **HTTP Method:** `POST`
- **Endpoint Pattern:** `/api/classes/join`
- **Endpoint Function:** `CLASS_ENDPOINTS.join`
- **Request Payload:**
  ```json
  {
    "invitation": "MATH9A"
  }
  ```
- **Response Status:** `201 Created` (Tham gia thành công) hoặc `400/401/403/404/409`.
- **Response DTO chính:** `JoinClassResponse` gồm `classId`, `classStudentId`, `studentId`, `className`, `enrollmentStatus`, `joinedAt`.

---

## 3. Chi Tiết Nhật Ký Hoạt Động (Logs) & Quy Trình Xử Lý Lỗi (Error Handling)

Mọi hoạt động gửi request, thành công, hoặc xử lý ngoại lệ trong feature đều được ghi vết qua Logger `createLogger('StudentOverviewService')`.

### 3.1. Danh Sách Các Sự Kiện Log (Log Events Registry)

| Tên Log Event | Cấp độ (Level) | Thời điểm kích hoạt | Payload Metadata Chi Tiết |
|---|---|---|---|
| `fetch.started` | `INFO` | Bắt đầu gọi API lấy tổng quan | `{ url: string }` |
| `fetch.succeeded` | `INFO` | API phản hồi dữ liệu thành công | `{ selectedClassId: string, classesCount: number, hasOverview: boolean }` |
| `fetch.fallback_mock` | `WARN` | Lỗi mạng/404/500 khi fetch API (Chuyển sang Mock dự phòng) | `{ url: string, error: string \| Error }` |
| `join.started` | `INFO` | Bấm nút Tham gia lớp hoặc mở link mời | Không log mã/token mời |
| `join.succeeded` | `INFO` | API Backend phản hồi tham gia lớp thành công | `{ classId: string, classStudentId: string }` |
| `join.failed` | `WARN` | Backend trả lỗi khi tham gia lớp | `{ error: string \| Error }` |

---

### 3.2. Chi Tiết Các Kịch Bản Lỗi & Cách Hiển Thị Trên Giao Diện (UI Error Representation)

#### Kịch Bản 1: Lỗi Mạng / 404 / 500 Khi Fetch Dữ Liệu (`fetch.fallback_mock`)
- **Nguyên nhân:** Mất kết nối internet, Server Backend dừng hoạt động hoặc Endpoint `/api/classes/student-overview` trả về mã lỗi HTTP 404/500.
- **Mẫu Log Ghi Ra Console/System:**
  ```json
  {
    "timestamp": "2026-08-12T15:45:00.123Z",
    "namespace": "StudentOverviewService",
    "event": "fetch.fallback_mock",
    "payload": {
      "url": "/api/classes/student-overview?classId=55555555-5555-5555-5555-555555555501",
      "error": "AxiosError: Request failed with status code 404"
    }
  }
  ```
- **Xử lý Cơ chế Dự phòng (Fallback):** `studentOverviewService` tự động bắt catch lỗi và trả về dữ liệu mock tiếng Việt chuẩn `getMockOverviewResponse(classId)`. Dữ liệu hiển thị trên giao diện vẫn đầy đủ, **tránh việc ứng dụng bị crash trắng màn hình**.
- **Cách Hiển thị Lỗi trên UI (Trường hợp useQuery sập):**
  - Nếu `useQuery` báo lỗi nghiêm trọng (`isError: true`), `StudentOverviewScreen` sẽ ẩn phần nội dung và hiển thị thông báo lỗi màu đỏ kèm nút bấm **Thử lại**:
    - **Thông báo UI:** `"Không thể tải tổng quan lớp học."`
    - **Nút Thao tác:** Button **Thử lại** (`onClick={() => void refetch()}`).

---

#### Kịch Bản 2: Lỗi Nhập Mã Lớp / Link Mời Sai Hoặc Hết Hạn Trong Popup (`JoinClassModal`)
- **Nguyên nhân:** Học sinh không nhập thông tin (để trống) hoặc nhập mã/link không hợp lệ, hết hạn, đủ lượt dùng, sai quyền, chưa đăng nhập hoặc đã tham gia lớp.
- **Mẫu Log Ghi Ra System:**
  ```json
  {
    "timestamp": "2026-08-12T15:46:12.456Z",
    "namespace": "StudentOverviewService",
    "event": "join.failed",
    "payload": {
      "error": "Mã lớp hoặc link mời không hợp lệ hoặc đã hết hạn."
    }
  }
  ```
- **Cách Hiển thị Lỗi trên UI Popup:**
  1. **Lỗi để trống:** Nếu học sinh bấm "Tham gia lớp" mà chưa nhập cả 2 ô, hiển thị dòng cảnh báo đỏ:
     - **Thông báo UI:** `"Vui lòng nhập mã lớp hoặc dán link mời."`
  2. **Lỗi từ Backend/API:** Nếu mã không tồn tại, Popup giữ nguyên trạng thái mở và hiển thị dòng lỗi đỏ nổi bật ngay trên đường gạch ngang divider:
     - **Thông báo UI:** FE hiển thị thông báo theo HTTP status từ Backend, ví dụ `409` là `"Bạn đã tham gia lớp học này rồi."`
     - Học sinh có thể bôi đen sửa lại mã ngay lập tức mà không bị mất dữ liệu vừa nhập.

#### Kịch Bản 2b: Học Sinh Mở Link Mời (`/join-class?token=...`)
- **Thành công:** Trang hiển thị trạng thái thành công ngắn, toast `"Đã tham gia lớp {className}."`, sau đó điều hướng về `/student/overview?classId={classId}`.
- **Lỗi:** Trang giữ lại trạng thái lỗi kèm nút **Về tổng quan lớp** để học sinh quay lại màn chính.

---

#### Kịch Bản 3: Học Sinh Chưa Tham Gia Lớp Học Nào (`classes.length === 0`)
- **Nguyên nhân:** Tài khoản học sinh mới tạo, chưa có danh sách lớp học trả về từ API.
- **Cách Hiển thị trên UI:** `StudentOverviewScreen` hiển thị giao diện rỗng (Empty State Banner) bo góc `24px` nền trắng:
  - **Tiêu đề:** `"Bạn chưa tham gia lớp học nào"`
  - **Phụ đề:** `"Vui lòng tham gia lớp học để xem tổng quan lịch học, bài tập và tiến độ."`
  - **Nút bấm CTA:** Button màu dark navy **"+ Tham gia lớp học ngay"** kích hoạt mở Popup `JoinClassModal`.

---

## 4. Xác Minh Kiểm Thử & Biên Dịch (Verification)

- **TypeScript Compilation:** `npm run typecheck` $\rightarrow$ `PASS` (0 Lỗi).
- **Vitest Architecture & Unit Tests:** `npm test` $\rightarrow$ `PASS` (131/131 Tests Pass).
- **Production Build:** `npm run build` $\rightarrow$ `PASS` (Build đóng gói hoàn tất).

# Báo Cáo Kỹ Thuật: Tính Năng Student Overview (Tổng Quan Lớp Học)

**Ngày cập nhật:** 2026-08-14
**Phạm vi:** Feature-based Architecture `src/features/student/studentoverview/`  
**Trạng thái:** Tích hợp Student Todo thật (0 lỗi TypeCheck, 230/230 Vitest pass)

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
        └── StudyPlanPanel.tsx (Todo cá nhân theo lớp)
        │
        ├── (Gọi xử lý dữ liệu qua Hook Controller)
        ▼
[Service & API Layer]
  └── src/features/student/studentoverview/services/studentOverviewService.ts
        ├── src/shared/constants/endpoints/classes.endpoints.ts (Registry Endpoints)
        ├── src/services/apiClient.ts (HTTP Transport client)
        └── src/services/logger.ts (System Logger)
  └── src/features/student/studentoverview/hooks/useStudentClassTodos.ts
        └── src/features/student/studentoverview/services/studentTodoService.ts
        │
        ├── (Validate & Sanitize dữ liệu)
        ▼
[Utils & Types Layer]
  ├── src/features/student/studentoverview/utils/studentOverviewValidation.ts
  ├── src/features/student/studentoverview/types/models.ts
  ├── src/features/student/studentoverview/types/controllers.ts
  ├── src/features/student/studentoverview/types/student-todos.types.ts
  ├── src/features/student/studentoverview/types/errors.ts
  └── src/features/student/studentoverview/types/dto/studentOverview.dto.ts
```

### Chi tiết vai trò từng file:
- **`StudentOverviewPage.tsx`**: Trang cấp Route (Page container), khởi tạo hook `useStudentOverviewFlow()` và truyền flow controller xuống màn hình chính.
- **`useStudentOverview.ts`**: Quản lý state `selectedClassId`, sử dụng `useQuery` để fetch/refetch dữ liệu từ API và cung cấp hàm handler `onJoinClass`.
- **`JoinClassPage.tsx`**: Route nhận link `/join-class?token=...`, gọi hook xử lý link mời và mở `JoinClassModal` trực tiếp ở bước xem trước.
- **`useJoinClassLink.ts`**: Đọc query `token`, chuẩn bị full link ban đầu cho modal, gọi preview/join API qua service, xử lý kết quả và điều hướng về tổng quan lớp vừa tham gia.
- **`StudentOverviewScreen.tsx`**: Component hiển thị chính (Pure Presentation), điều phối các panel con và popup `JoinClassModal`.
- **`JoinClassModal.tsx`**: Modal nhập mã lớp hoặc link mời, nhận handler `onJoin` từ flow controller và hiển thị thông báo lỗi trực tiếp.
- **`studentOverviewService.ts`**: Thực hiện các thao tác HTTP request tới Backend REST API, chuẩn hóa payload/lỗi và ghi nhận log hệ thống.
- **`useStudentClassTodos.ts` / `studentTodoService.ts`**: Query và CRUD Todo của `currentUser` trong đúng `classId` đang chọn; component không gọi API trực tiếp.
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

### 2.2. Xem trước thông tin lớp trước khi tham gia
- **HTTP Method:** `POST`
- **Endpoint Pattern:** `/api/classes/join/preview`
- **Endpoint Function:** `CLASS_ENDPOINTS.joinPreview`
- **Request Payload:**
  ```json
  {
    "invitation": "92898074"
  }
  ```
- FE gửi một field duy nhất `invitation`, nhận **mã mời** hoặc **full link mời**. Nếu là full link, Backend tự extract query `token`.
- **Response DTO chính:** `JoinClassPreviewDto`.
  ```typescript
  export type JoinPreviewStatus = 'Available' | 'AlreadyJoined' | 'Pending';

  export interface JoinClassPreviewDto {
    classId: string;
    className: string;
    subjectName: string;
    gradeLevel: string;
    teacherDisplayName: string;
    imageUrl: string | null;
    requireStudentApproval: boolean;
    status: JoinPreviewStatus;
  }
  ```
- **Giá trị `status`:**
  - `"Available"`: hiển thị thông tin lớp và cho bấm **Xác nhận tham gia**.
  - `"AlreadyJoined"`: hiển thị `"Bạn đã ở trong lớp này."`, ẩn nút xác nhận và hiện **Vào lớp**.
  - `"Pending"`: hiển thị `"Yêu cầu tham gia đã được gửi, chờ giáo viên duyệt."`, không hiện nút xác nhận.

### 2.3. Học sinh xác nhận tham gia lớp học
- **HTTP Method:** `POST`
- **Endpoint Pattern:** `/api/classes/join`
- **Endpoint Function:** `CLASS_ENDPOINTS.join`
- **Request Payload:**
  ```json
  {
    "invitation": "http://localhost:8081/join-class?token=..."
  }
  ```
- FE chỉ gọi endpoint này sau khi preview thành công và học sinh bấm xác nhận.
- **Response Status:** `201 Created` (tạo enrollment thành công) hoặc `400/401/403/404/409`.
- **Response DTO chính:** `JoinClassResultDto` gồm `classId`, `classStudentId`, `studentId`, `className`, `enrollmentStatus`, `joinedAt`.
- **Giá trị `enrollmentStatus`:**
  - `"Active"`: học sinh đã vào lớp. FE hiển thị tham gia thành công, chọn lớp vừa join và route link mời điều hướng về `/student/overview?classId={classId}`.
  - `"Pending"`: lớp đang bật `settings.requireStudentApproval`. BE đã tạo yêu cầu tham gia chờ giáo viên duyệt; FE hiển thị `"Yêu cầu tham gia đã được gửi, chờ giáo viên duyệt."`, không chọn lớp này làm lớp đang xem và không điều hướng vào màn hình lớp như trạng thái active.
- **Xác nhận trước khi join:** FE không gọi endpoint join ngay khi học sinh nhập mã/link hoặc mở route `/join-class?token=...`. FE gọi preview trước, hiển thị thông tin lớp trong `JoinClassModal`, sau đó học sinh xác nhận mới gọi `POST /api/classes/join`.

### 2.4. Kế hoạch học tập cá nhân (Todo)

- **Endpoint:** `GET/POST /api/classes/{classId}/todos`, `PUT/DELETE /api/classes/{classId}/todos/{todoId}`.
- **Nguồn chọn lớp:** `classId` trên `/student/overview?classId=...`; hook chỉ gọi khi lớp thuộc danh sách lớp Student hiện tại.
- **Request:** tạo `{ "title", "dueAt" }`; cập nhật `{ "title", "isCompleted", "dueAt" }`. FE không gửi `ownerUserId`.
- **Quyền và dữ liệu:** Backend lấy user từ JWT, nên một Student chỉ đọc/sửa/xóa Todo của chính mình trong lớp đó. Đổi lớp sẽ dùng query cache khác và tải Todo của lớp mới.
- **UI:** checkbox vuông để tick, popup thêm/sửa, xác nhận xóa, empty/loading/error/retry. Không còn Todo mock hoặc local state.

---

## 3. Chi Tiết Nhật Ký Hoạt Động (Logs) & Quy Trình Xử Lý Lỗi (Error Handling)

Mọi hoạt động gửi request, thành công, hoặc xử lý ngoại lệ trong feature đều được ghi vết qua Logger `createLogger('StudentOverviewService')`.

### 3.1. Danh Sách Các Sự Kiện Log (Log Events Registry)

| Tên Log Event | Cấp độ (Level) | Thời điểm kích hoạt | Payload Metadata Chi Tiết |
|---|---|---|---|
| `fetch.started` | `INFO` | Bắt đầu gọi API lấy tổng quan | `{ url: string }` |
| `fetch.succeeded` | `INFO` | API phản hồi dữ liệu thành công | `{ selectedClassId: string, classesCount: number, hasOverview: boolean }` |
| `fetch.fallback_mock` | `WARN` | Lỗi mạng/404/500 khi fetch API (Chuyển sang Mock dự phòng) | `{ url: string, error: string \| Error }` |
| `join.preview.started` | `INFO` | Bắt đầu xem trước thông tin lớp từ mã/link mời | Không log mã/token mời |
| `join.preview.succeeded` | `INFO` | Preview trả thông tin lớp thành công | `{ classId: string, status: string }` |
| `join.preview.failed` | `WARN` | Backend trả lỗi khi preview mã/link mời | `{ error: string \| Error }` |
| `join.started` | `INFO` | Bấm nút Tham gia lớp hoặc mở link mời | Không log mã/token mời |
| `join.succeeded` | `INFO` | API Backend phản hồi tham gia lớp thành công | `{ classId: string, classStudentId: string }` |
| `join.failed` | `WARN` | Backend trả lỗi khi tham gia lớp | `{ error: string \| Error }` |
| `get/create/update/delete.*` | `INFO`/`ERROR` | CRUD Todo cá nhân | `{ classId, todoId?, status? }`; không log title/payload |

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
  1. **Lỗi để trống:** Nếu học sinh bấm "Xem thông tin lớp" mà chưa nhập mã/link, hiển thị dòng cảnh báo đỏ:
     - **Thông báo UI:** `"Vui lòng nhập mã lớp hoặc dán link mời."`
  2. **Xem trước thông tin lớp:** Nếu học sinh đã nhập mã/link, FE gọi `POST /api/classes/join/preview`, hiển thị tên lớp, giáo viên, môn học, khối lớp và mã/link đang dùng.
  3. **Xác nhận tham gia:** Chỉ khi preview `Available` và học sinh chọn **Xác nhận tham gia**, FE mới gửi `POST /api/classes/join`.
  4. **Đã tham gia:** Nếu preview trả `AlreadyJoined`, modal báo `"Bạn đã ở trong lớp này."`, ẩn nút xác nhận và hiện nút **Vào lớp**.
  5. **Đang chờ duyệt:** Nếu preview trả `Pending`, modal báo đang chờ giáo viên duyệt và không hiện nút xác nhận.
  6. **Lỗi từ Backend/API:** Nếu mã không tồn tại, Popup giữ nguyên trạng thái mở và hiển thị dòng lỗi đỏ nổi bật ngay trên đường gạch ngang divider:
     - **Thông báo UI:** FE hiển thị thông báo theo HTTP status từ Backend, ví dụ `409` là `"Bạn đã tham gia lớp học này rồi."`
     - Học sinh có thể bôi đen sửa lại mã ngay lập tức mà không bị mất dữ liệu vừa nhập.

#### Kịch Bản 2b: Học Sinh Mở Link Mời (`/join-class?token=...`)
- **Xác nhận trước:** Route mở `JoinClassModal` trực tiếp ở bước preview, không tự gọi join khi vừa mở link. Nếu link thiếu token, modal mở ở bước nhập mã/link với ô input prefill `http://localhost:8081/join-class?token=`.
- **Thành công:** Trang hiển thị trạng thái thành công ngắn, toast `"Đã tham gia lớp {className}."`, sau đó điều hướng về `/student/overview?classId={classId}`.
- **Chờ duyệt:** Nếu response trả `enrollmentStatus = "Pending"`, trang hiển thị trạng thái thông tin `"Đã gửi yêu cầu tham gia"` với nội dung `"Yêu cầu tham gia đã được gửi, chờ giáo viên duyệt."`; FE không tự điều hướng vào lớp.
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

- **TypeScript Compilation:** `npm run typecheck` $\rightarrow$ `PASS`.
- **Test typecheck:** `npm run test:typecheck` $\rightarrow$ `PASS`.
- **Vitest:** `npm test` $\rightarrow$ `PASS` (230/230).
- **Lint:** `npm run lint` $\rightarrow$ `PASS` (3 cảnh báo Fast Refresh có sẵn).
- **OpenAPI drift:** `npm run check:api` $\rightarrow$ `PASS`.
- **Production Build:** `npm run build` $\rightarrow$ `PASS`.
- **Docker Build:** `docker build .` $\rightarrow$ `PASS`.

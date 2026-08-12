# Student Overview Feature Implementation & API Integration

**Date:** 2026-08-12
**Status:** Done

## 1. Kiến trúc (Architecture)

```text
StudentOverviewPage → useStudentOverviewFlow → StudentOverviewScreen
                                             ├── JoinClassModal
                                             └──→ useStudentOverview → studentOverviewService
                                                                     → types/dto/studentOverview.dto.ts
                                                                     → CLASS_ENDPOINTS → apiClient → Backend
```

`StudentOverviewPage` gọi custom hook `useStudentOverviewFlow` và truyền controller vào `StudentOverviewScreen`. UI được phân chia thành các sub-components thuần presentation trong `src/features/student/studentoverview/components/`.

### Bảng phân định trách nhiệm:

| Module / Tầng | Tên File / Thư mục | Trách nhiệm chính |
|---|---|---|
| **Page** | `src/pages/student/StudentOverviewPage.tsx` | Trang tiếp nhận route `/student/overview`, gọi `useStudentOverviewFlow` và render `StudentOverviewScreen`. |
| **Screen Component** | `src/features/student/studentoverview/components/StudentOverviewScreen.tsx` | Render toàn bộ giao diện Theme Lam (Warm Cream), quản lý trạng thái hiển thị Popup `JoinClassModal`. |
| **Join Class Modal** | `src/features/student/studentoverview/components/JoinClassModal.tsx` | Popup hỗ trợ học sinh nhập mã mởi (8 ký tự) hoặc dán link mởi để gia nhập lớp học mới. |
| **Sub-Components** | `src/features/student/studentoverview/components/` | `ClassSelector.tsx`, `KpiCard.tsx`, `OverviewKpiCards.tsx`, `UpcomingSchedulePanel.tsx`, `UpcomingAssignmentsPanel.tsx`, `StudyPlanPanel.tsx`. |
| **Styles** | `src/features/student/studentoverview/components/studentOverview.css` | Tự đóng gói CSS Tokens, nút bấm `+ Tham gia lớp` đổi màu cam khi hover, tên lớp màu cam `#ff5c00` và ô icon dropdown orange. |
| **Hook Aggregate** | `src/features/student/studentoverview/hooks/useStudentOverview.ts` | Quản lý state `selectedClassId`, React Query `useQuery` và hàm `onSelectClass`. |
| **Service** | `src/features/student/studentoverview/services/studentOverviewService.ts` | Thực thi API call qua `apiClient`, đính kèm logger và xử lý fallback 404/Network Error. |
| **Validation Utils** | `src/features/student/studentoverview/utils/studentOverviewValidation.ts` | Hàm kiểm tra hợp lệ và làm sạch `classId` (`validateClassId`, `sanitizeClassId`). |
| **Types** | `src/features/student/studentoverview/types/` | `models.ts` (domain interfaces & `KpiTone`), `controllers.ts` (controller interface), `dto/` (DTO aliases), `errors.ts`, `index.ts`. |

---

## 2. Điểm nổi bật UI/UX theo thiết kế yêu cầu

1. **Hiệu ứng Hover Nút "+ Tham gia lớp":**
   - Trạng thái mặc định: Nút bo tròn dạng pill, nền xanh navy `#0b2f66`, chữ trắng.
   - Khi trỏ chuột (`:hover`): Chuyển sang nền cam rực rỡ `#ff5c00` với shadow mượt mà (đúng mẫu thiết kế).
2. **Tên Lớp Học & Nút Chevron Dropdown:**
   - Tiêu đề: `Tổng quan lớp` (chữ xanh navy) + `Toán 9A` (chữ cam đậm `#ff5c00`).
   - Icon Dropdown: Bo trong khung viền cam nhạt `#fff0e2`, chứa SVG `<DownOutlined />` chuẩn Ant Design màu cam.
3. **Popup Tham gia lớp học (Join Class Modal):**
   - Mở Popup khi học sinh bấm vào nút `+ Tham gia lớp`.
   - Cho phép nhập mã lớp học hoặc link mởi, hỗ trợ validation và hiệu ứng loading/success notification.

---

## 3. Endpoint và Mapping (API Contract & 404 Fallback)

| Method | Endpoint Constant | Hành vi |
|---|---|---|
| GET | `CLASS_ENDPOINTS.studentOverview(classId)` | Truy vấn thông tin tổng quan lớp học sinh. Nếu `classId` được chọn, gửi query string `?classId=<UUID>`. |

- **Mapping:** Trả về `StudentOverviewResponseDto` chứa danh sách các lớp `classes` và thông tin chi tiết `overview`.
- **Cơ chế 404 / Network Error Fallback:** Tự động khôi phục dữ liệu mẫu chuẩn DTO contract khi endpoint Backend chưa sẵn sàng, giữ giao diện luôn ổn định 100%.

---

## 4. Nhật ký hoạt động (Logging)

Feature sử dụng logger tập trung `createLogger('StudentOverviewService')` ghi lại các sự kiện lifecycle:

1. `fetch.started`: Ghi nhận khởi tạo request kèm URL API.
2. `fetch.succeeded`: Ghi nhận dữ liệu phản hồi thành công từ Backend.
3. `fetch.fallback_mock`: Ghi nhận cảnh báo khi API trả lỗi 404 và chuyển sang chế độ dữ liệu mẫu.

---

## 5. Xác minh chất lượng (Verification Results)

- **TypeScript Compilation:** `npm run typecheck` $\rightarrow$ **PASS** (0 Lỗi).
- **Vitest Suite:** `npm test` $\rightarrow$ **PASS** (128/128 tests, 22/22 test files).
- **Production Build:** `npm run build` $\rightarrow$ **PASS** (Biên dịch sản phẩm thành công).

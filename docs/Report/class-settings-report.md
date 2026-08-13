# Báo Cáo Tổng Kết: Chức Năng Cài Đặt Lớp (Class Settings)

- **Dự án**: TuteClass — FrontEnd
- **Màn hình**: Class Settings của Giáo viên (`/teacher/classes/:classId/settings`)
- **Ngày hoàn thành**: 14/08/2026
- **Tuân thủ**: 100% TuteClass — Class Settings FE/BE Contract (v2) và thiết kế giao diện Ảnh 1.

---

## 1. Tóm Tắt Công Việc Đã Thực Hiện

1. **Thiết kế & Khai báo Kiểu dữ liệu DTO (`class-settings.types.ts` & `errors.ts`)**:
   - Khai báo đầy đủ các kiểu dữ liệu `FeeType`, `ClassStatus`, `GradeLevel`, `ClassSettings`, `SubjectSummary`, `ClassSettingsDetail`, `UpdateClassSettingsRequest`.
   - Tạo class `ClassSettingsApiError` quản lý các trạng thái lỗi API (`400`, `401`, `403`, `404`, `409 Conflict`), `fieldErrors` và `traceId`.

2. **Cấu hình API Endpoints & Service (`classes.endpoints.ts` & `classSettingsService.ts`)**:
   - Bổ sung endpoint `settings: /api/classes/{classId}/settings` và `deleteClass: /api/classes/{classId}`.
   - Xây dựng `classSettingsService` xử lý 4 thao tác API:
     - `GET /api/classes/{classId}/settings`: Tải và chuẩn hóa dữ liệu cài đặt lớp.
     - `PUT /api/classes/{classId}/settings`: Cập nhật toàn bộ thông tin cài đặt lớp với full payload validation.
     - `DELETE /api/classes/{classId}`: Xóa mềm lớp học (trả về status 204 No Content).
     - `POST /api/classes/images`: Đổi ảnh đại diện lớp học.

3. **React Query Hooks & Flow Controller (`useClassSettings.ts` & `useClassSettingsFlow.ts`)**:
   - `useClassSettingsQuery`, `useUpdateClassSettingsMutation`, `useDeleteClassMutation` tự động quản lý cache invalidation.
   - `useClassSettingsFlow`:
     - Đồng bộ và chuyển đổi giữa 2 tab (`⚙ Cài đặt lớp` & `🔗 Cài đặt mã tham gia`) theo URL hash `#invite-settings`.
     - Quản lý state pre-fill form, xem trước / tải ảnh mới / xóa ảnh (`imageUrl = null`).
     - Tự động chuyển `feeAmount = 0` và disable input khi chọn hình thức học phí *Miễn phí*.
     - Quản lý Modal xác nhận xóa lớp và điều hướng về `/teacher/overview` sau khi xóa.
     - Bắt lỗi tiếng Việt thân thiện (ví dụ lỗi `409 Conflict`: *"Bạn đã có một lớp khác với tên này."*).

4. **Xây Dựng Giao Diện Chuẩn 100% Thiết Kế Ảnh 1 (`ClassSettingsScreen.tsx` & `classSettingsScreen.css`)**:
   - **Header & Navigation**: Tiêu đề lớp màu cam nổi bật, chuyển tab bằng URL hash `#invite-settings`.
   - **Khối 1: THÔNG TIN LỚP**: Khung ảnh đại diện kèm nút *Đổi ảnh* & *Xóa ảnh*, Tên lớp (max 255 chars), Môn học (Disabled + Badge *🔒 Không thể sửa*), Khối lớp (Select dropdown), Mô tả (max 2000 chars).
   - **Khối 2: HỌC PHÍ**: Radio chọn Miễn phí / Theo tháng / Theo buổi, số tiền format VNĐ hàng nghìn, banner hướng dẫn.
   - **Khối 3: TRẠNG THÁI LỚP**: 2 Card lựa chọn *Hoạt động* (`Active`) và *Hoàn thành* (`Completed`) với viền màu cam rực rỡ khi được chọn.
   - **Khối 4: THIẾT LẬP LỚP**: 4 công tắc Switch tương ứng 4 quyền hoạt động với các icon sắc màu (Xanh lá, Xanh dương, Tím, Cam).
   - **Footer Actions Bar**: Nút *Xóa lớp* (Màu đỏ/Danger) kèm mô tả cảnh báo và Modal xác nhận, nút *Hủy* và nút *Lưu thay đổi* (Màu cam).

5. **Trang Điều Hướng (`TeacherClassSettingsPage.tsx`)**:
   - Lấy `classId` từ URL `useParams()`, liên kết với `useClassSettingsFlow` và render `ClassSettingsScreen`.

---

## 2. Danh Sách Các File Đã Tạo & Chỉnh Sửa

| STT | Loại | Đường dẫn File | Mô tả chi tiết |
|---|---|---|---|
| 1 | **[NEW]** | [class-settings.types.ts](file:///e:/Capstone/Project/FrontEnd/src/features/teaching/class-settings/types/class-settings.types.ts) | Định nghĩa các kiểu DTO và controller interface |
| 2 | **[NEW]** | [errors.ts](file:///e:/Capstone/Project/FrontEnd/src/features/teaching/class-settings/types/errors.ts) | Định nghĩa ClassSettingsApiError |
| 3 | **[MODIFY]** | [classes.endpoints.ts](file:///e:/Capstone/Project/FrontEnd/src/shared/constants/endpoints/classes.endpoints.ts) | Bổ sung endpoint settings và deleteClass |
| 4 | **[NEW]** | [classSettingsService.ts](file:///e:/Capstone/Project/FrontEnd/src/features/teaching/class-settings/services/classSettingsService.ts) | Service gọi API GET/PUT/DELETE cài đặt lớp |
| 5 | **[NEW]** | [useClassSettings.ts](file:///e:/Capstone/Project/FrontEnd/src/features/teaching/class-settings/hooks/useClassSettings.ts) | React Query hooks quản lý query & mutation |
| 6 | **[NEW]** | [useClassSettingsFlow.ts](file:///e:/Capstone/Project/FrontEnd/src/features/teaching/class-settings/hooks/useClassSettingsFlow.ts) | Hook quản lý state form & nghiệp vụ màn hình |
| 7 | **[NEW]** | [ClassSettingsScreen.tsx](file:///e:/Capstone/Project/FrontEnd/src/features/teaching/class-settings/components/ClassSettingsScreen.tsx) | Component giao diện người dùng khớp Ảnh 1 |
| 8 | **[NEW]** | [classSettingsScreen.css](file:///e:/Capstone/Project/FrontEnd/src/features/teaching/class-settings/components/classSettingsScreen.css) | Style CSS Vanilla cho Class Settings |
| 9 | **[MODIFY]** | [TeacherClassSettingsPage.tsx](file:///e:/Capstone/Project/FrontEnd/src/pages/teacher/TeacherClassSettingsPage.tsx) | Trang điều hướng hiển thị màn hình Cài đặt lớp |
| 10 | **[NEW]** | [classSettingsApi.test.ts](file:///e:/Capstone/Project/FrontEnd/tests/features/teaching/classSettingsApi.test.ts) | Unit tests kiểm thử API service contract |
| 11 | **[NEW]** | [TeacherClassSettingsPage.test.tsx](file:///e:/Capstone/Project/FrontEnd/tests/pages/teacher/TeacherClassSettingsPage.test.tsx) | Integration tests kiểm thử giao diện & luồng UI |
| 12 | **[MODIFY]** | [TeacherOverviewPage.test.tsx](file:///e:/Capstone/Project/FrontEnd/tests/pages/teacher/TeacherOverviewPage.test.tsx) | Cập nhật assertion cho trang Class Settings thực tế |
| 13 | **[NEW]** | [class-settings-report.md](file:///e:/Capstone/Project/FrontEnd/docs/Report/class-settings-report.md) | File báo cáo tổng kết chi tiết công việc |

---

## 3. Kết Quả Kiểm Thử (Verification Results)

- **Unit & Integration Tests (`vitest`)**:
  - `classSettingsApi.test.ts`: **6/6 PASS**
  - `TeacherClassSettingsPage.test.tsx`: **7/7 PASS**
  - Full Test Suite (`npm run test`): **28/28 Test Files PASS (187/187 tests PASS 100%)**.
- **Static Code Analysis**:
  - `npm run lint`: **0 ERRORS** (3 warnings cũ từ context khác).
  - `npx tsc --noEmit`: **0 ERRORS** (Typecheck thành công 100%).

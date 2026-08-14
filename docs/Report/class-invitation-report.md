# Báo Cáo Tổng Kết Logic: Chức Năng Cài Đặt Mã Tham Gia (Class Invitation Settings)

- **Dự án**: TuteClass — FrontEnd
- **Màn hình**: Class Settings — Tab Cài đặt mã tham gia (`/teacher/classes/:classId/settings#invite-settings`)
- **Ngày hoàn thành**: 14/08/2026
- **Tuân thủ**: 100% M2 Invitation Contract và quy định xử lý dữ liệu Backend real API.

---

## 1. Tóm Tắt Chi Tiết Xử Lý LOGIC & Nghiệp Vụ (Logic Implementation Report)

*Ghi chú: Theo yêu cầu của người dùng, báo cáo này tập trung 100% vào các xử lý LOGIC, không tính phần giao diện visual/styling.*

### 1. Khai báo DTOs & Định tuyến API Endpoint
- **File**: `src/features/teaching/class-settings/types/invitation.types.ts` & `src/shared/constants/endpoints/classes.endpoints.ts`
- **Logic**:
  - Định nghĩa chuẩn các đối tượng DTO theo M2 Invitation Contract:
    - `ClassInvitationDto`: Chi tiết đối tượng mã lời mời (`invitationId`, `classId`, `inviteCode`, `inviteToken`, `inviteLink`, `maxUses`, `usedCount`, `expiresAt`, `isActive`, `createdByUserId`, `createdAt`).
    - `ClassInvitationsListDto`: Đối tượng chứa danh sách mã mời từ API `GET /api/classes/{classId}/invitations`.
    - `CreateInvitationRequest`: Payload gửi lên `POST /api/classes/{classId}/invitations` (`maxUses: number | null`, `expiresAt: string | null`).
    - `UpdateInvitationRequest`: Payload gửi lên `PUT /api/classes/{classId}/invitations/{invitationId}` (`maxUses: number | null`, `expiresAt: string | null`, `isActive: boolean`).
  - Khai báo các API Endpoints bằng các hàm mã hóa an toàn `encodeURIComponent`:
    - `invitations: (classId) => /api/classes/{classId}/invitations`
    - `updateInvitation: (classId, invitationId) => /api/classes/{classId}/invitations/{invitationId}`

---

### 2. Service Gọi API & Chuẩn Hóa Lỗi HTTP
- **File**: `src/features/teaching/class-settings/services/classInvitationService.ts`
- **Logic**:
  - `getInvitations(classId)`: Xử lý yêu cầu `GET /api/classes/{classId}/invitations`, trả về danh sách các mã lời mời xếp theo thứ tự mới nhất ở trên.
  - `createInvitation(classId, payload)`: Xử lý gửi yêu cầu `POST /api/classes/{classId}/invitations`, trả về thông tin mã mới vừa được sinh ra (status `201 Created`).
  - `updateInvitation(classId, invitationId, payload)`: Xử lý gửi yêu cầu `PUT /api/classes/{classId}/invitations/{invitationId}`, cập nhật các trường editable (`maxUses`, `expiresAt`, `isActive`) (status `200 OK`).
  - `parseApiError`: Bắt và bọc toàn bộ các lỗi HTTP từ Axios (status `400` validation, `401` hết hạn phiên, `403` không có quyền, `404` không tìm thấy) thành thể hiện của `ClassSettingsApiError` kèm message tiếng Việt rõ ràng.

---

### 3. Xử Lý Chuyển Đổi Múi Giờ (Timezone Offset Conversion)
- **File**: `src/features/teaching/class-settings/hooks/useInvitationFlow.ts` (`toISOWithOffset` & `formatExpiryDateTime`)
- **Logic**:
  - **Gửi lên Backend (`toISOWithOffset`)**: Khi người dùng chọn hạn sử dụng từ DatePicker (ngày giờ địa phương Việt Nam), hàm tự động tính toán timezone offset (+7 giờ) và chuyển đổi thành dạng ISO String chuẩn kèm múi giờ: `YYYY-MM-DDTHH:mm:ss+07:00` (ví dụ: `2026-08-20T10:00:00+07:00`). Backend nhận chuỗi này sẽ tự chuyển đổi chính xác về định dạng UTC ISO trong cơ sở dữ liệu (`2026-08-20T03:00:00Z`).
  - **Nhận từ Backend & Hiển thị (`formatExpiryDateTime`)**: Nhận chuỗi UTC ISO String từ Backend response, hàm dùng `Intl.DateTimeFormat` với múi giờ `Asia/Ho_Chi_Minh` để format lại thành ngày giờ chuẩn tiếng Việt: `DD/MM/YYYY HH:mm (UTC+07:00)` (ví dụ: `20/08/2026 10:00 (UTC+07:00)`). Trả về `"Không có hạn"` nếu `expiresAt == null`.

---

### 4. Thuật Toán Tính Toán Trạng Thái Mã Mời (Usability Status Calculation)
- **File**: `src/features/teaching/class-settings/hooks/useInvitationFlow.ts` (`getInvitationStatus`)
- **Logic**:
  Một mã lời mời có thể rơi vào 1 trong 4 trạng thái duy nhất theo thứ tự ưu tiên kiểm tra:
  1. `Inactive` ("Đã vô hiệu hóa"): Khi `isActive === false`.
  2. `Expired` ("Hết hạn"): Khi `expiresAt !== null` và thời điểm `Date.parse(expiresAt) <= Date.now()`.
  3. `MaxUsesReached` ("Hết lượt dùng"): Khi `maxUses !== null` và `usedCount >= maxUses`.
  4. `Active` ("Đang hoạt động"): Khi các điều kiện trên đều thỏa mãn (`isActive === true`, chưa hết hạn và chưa hết lượt).

---

### 5. Quản Lý Cache & State Mutators với React Query
- **File**: `src/features/teaching/class-settings/hooks/useClassInvitations.ts` & `useInvitationFlow.ts`
- **Logic**:
  - `useClassInvitationsQuery`: Sử dụng React Query quản lý việc fetch & caching danh sách mã mời theo key `['teacher-classes', classId, 'invitations']` với `staleTime: 2 phút`.
  - `useCreateInvitationMutation`: Mutation xử lý tạo mã mới. Khi mutation thành công, tự động gọi `queryClient.invalidateQueries` để cập nhật lại tức thì danh sách mã mời mà không cần reload trang.
  - `useUpdateInvitationMutation`: Mutation xử lý cập nhật mã mời. Tự động invalidate cache để làm mới danh sách sau khi sửa hoặc đổi trạng thái `isActive`.

---

### 6. Validation Dữ Liệu Form & Ràng Buộc Nghiệp Vụ (Form Validation Rules)
- **File**: `src/features/teaching/class-settings/hooks/useInvitationFlow.ts`
- **Logic**:
  - **Tạo mã mới**:
    - `maxUses`: Nếu người dùng nhập, bắt buộc phải là số nguyên `> 0`.
    - `expiresAt`: Nếu người dùng chọn ngày, bắt buộc phải là một thời điểm ở tương lai (`> Date.now()`).
  - **Chỉnh sửa mã mời**:
    - `maxUses`: Nếu người dùng thay đổi, bắt buộc phải `>= usedCount` (không cho phép giảm giới hạn nhỏ hơn số lượt học sinh đã dùng).
    - `expiresAt`: Nếu người dùng thay đổi sang thời điểm khác, bắt buộc phải ở tương lai.
  - **Quick Toggle Active**: Cho phép bật/tắt nhanh trạng thái kích hoạt `isActive` thông qua menu thao tác hoặc công tắc switch.

---

### 7. Tương Tác Bộ Nhớ Tạm (Clipboard API) & Feedback Notification
- **File**: `src/features/teaching/class-settings/hooks/useInvitationFlow.ts` (`copyCode` & `copyLink`)
- **Logic**:
  - `copyCode(code)`: Sử dụng `navigator.clipboard.writeText(code)` để lưu mã vào Clipboard và gọi `messageApi.success('Đã sao chép mã mời [12345678]!')`.
  - `copyLink(link)`: Sử dụng `navigator.clipboard.writeText(link)` để lưu đường dẫn đầy đủ vào Clipboard và gọi `messageApi.success('Đã sao chép đường dẫn tham gia!')`.

---

## 2. Danh Sách Các File Logic Đã Tạo & Chỉnh Sửa

| STT | Loại | Đường dẫn File | Mô tả Logic chính |
|---|---|---|---|
| 1 | **[NEW]** | [invitation.types.ts](file:///e:/Capstone/Project/FrontEnd/src/features/teaching/class-settings/types/invitation.types.ts) | Định nghĩa các DTO models & status types theo contract BE |
| 2 | **[MODIFY]** | [classes.endpoints.ts](file:///e:/Capstone/Project/FrontEnd/src/shared/constants/endpoints/classes.endpoints.ts) | Bổ sung helper endpoint `updateInvitation` |
| 3 | **[NEW]** | [classInvitationService.ts](file:///e:/Capstone/Project/FrontEnd/src/features/teaching/class-settings/services/classInvitationService.ts) | Service thực thi 3 lệnh API GET/POST/PUT & bắt lỗi HTTP |
| 4 | **[NEW]** | [useClassInvitations.ts](file:///e:/Capstone/Project/FrontEnd/src/features/teaching/class-settings/hooks/useClassInvitations.ts) | React Query hooks quản lý query & invalidate cache mutations |
| 5 | **[NEW]** | [useInvitationFlow.ts](file:///e:/Capstone/Project/FrontEnd/src/features/teaching/class-settings/hooks/useInvitationFlow.ts) | Hook tổng hợp xử lý timezone offset, calculate status, form validation, clipboard & state modal |
| 6 | **[NEW]** | [InvitationSettingsTab.tsx](file:///e:/Capstone/Project/FrontEnd/src/features/teaching/class-settings/components/InvitationSettingsTab.tsx) | Component tab mã tham gia liên kết logic từ `useInvitationFlow` |
| 7 | **[MODIFY]** | [ClassSettingsScreen.tsx](file:///e:/Capstone/Project/FrontEnd/src/features/teaching/class-settings/components/ClassSettingsScreen.tsx) | Tích hợp `InvitationSettingsTab` vào màn hình chính |
| 8 | **[NEW]** | [classInvitationApi.test.ts](file:///e:/Capstone/Project/FrontEnd/tests/features/teaching/classInvitationApi.test.ts) | Unit tests kiểm thử API service logic (GET, POST, PUT, 400 error) |
| 9 | **[NEW]** | [InvitationSettingsTab.test.tsx](file:///e:/Capstone/Project/FrontEnd/tests/features/teaching/InvitationSettingsTab.test.tsx) | Integration tests kiểm thử luồng tương tác logic (render, create, edit, status) |
| 10 | **[MODIFY]** | [TeacherClassSettingsPage.test.tsx](file:///e:/Capstone/Project/FrontEnd/tests/pages/teacher/TeacherClassSettingsPage.test.tsx) | Cập nhật MSW handler & tab navigation assertion |
| 11 | **[NEW]** | [class-invitation-report.md](file:///e:/Capstone/Project/FrontEnd/docs/Report/class-invitation-report.md) | File báo cáo tổng kết chuyên sâu phần LOGIC |

---

## 3. Kết Quả Verification Logic & Tự Động Hóa

- **Unit & Integration Tests (`vitest`)**:
  - `classInvitationApi.test.ts`: **4/4 PASS**
  - `InvitationSettingsTab.test.tsx`: **3/3 PASS**
  - `classSettingsApi.test.ts`: **6/6 PASS**
  - `TeacherClassSettingsPage.test.tsx`: **7/7 PASS**
  - **Tổng cộng**: **20/20 PASS 100%**.
- **Static Code Analysis**:
  - `npm run typecheck`: **0 ERRORS** (`npx tsc --noEmit` thành công).

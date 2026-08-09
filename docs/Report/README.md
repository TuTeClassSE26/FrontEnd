# Quy Chuẩn Development Report — TuteClass Frontend Team

Tài liệu này quy định chuẩn hóa cách tạo và quản lý **Development Report** cho dự án TuteClass Frontend. 
Mục tiêu giúp tất cả các thành viên trong team nắm bắt nhanh chóng kiến trúc, code thay đổi, API đã tích hợp, logic xử lý và kết quả kiểm thử của mỗi Feature/Task.

---

## 1. Mục Đích Của Report

- **Kiến thức tập trung:** Giúp người khác xem lại code của bạn hiểu ngay *Làm gì? Làm ở đâu? Vì sao làm?* mà không cần đọc từng dòng commit history.
- **Tài liệu hóa Architecture:** Thể hiện rõ luồng dữ liệu từ UI -> Hook -> Service -> API Client -> Backend.
- **Theo dõi Tiến độ Thực tế:** Phản ánh chính xác trạng thái thực tế của tính năng (Done / In Progress / Blocked).

---

## 2. Khi Nào Cần Tạo Report

### 🟢 NÊN tạo Report cho:
- Feature lớn hoặc Module mới (ví dụ: `auth`, `class-management`, `tuition`, `notifications`).
- Tích hợp REST API / GraphQL mới.
- Tái cấu trúc (Refactoring) quy mô trang hoặc Routing.
- Một nhóm công việc có giá trị và phạm vi rõ ràng.

### 🔴 KHÔNG CẦN tạo Report cho:
- Sửa lỗi chính tả (typo).
- Đổi text nhỏ hoặc sửa màu/padding/margin đơn giản.
- Sửa lỗi CSS minor.
- Refactoring nhỏ trong phạm vi 1 function/component không làm thay đổi luồng nghiệp vụ.

---

## 3. Naming Convention (Quy Tắc Đặt Tên File)

- **Cấu trúc:** `docs/Report/<feature-name>.md`
- **Định dạng tên file:** Sử dụng chữ thường, nối với nhau bằng dấu gạch ngang (`lower-kebab-case`).
- **Quy tắc:**
  - ❌ **KHÔNG** dùng số thứ tự đầu file (ví dụ: `001-users-profile.md`, `01-auth.md`).
  - ❌ **KHÔNG** đưa tên Developer vào tên file (ví dụ: `users-profile-huy.md`).
  - 🌐 Thông tin Developer và Ngày tháng được ghi **bên trong** nội dung file.

### Ví dụ hợp lệ:
```text
docs/Report/
├── README.md
├── users-profile.md
├── landing-page.md
├── class-management.md
└── teacher-schedule.md
```

---

## 4. Quy Tắc Viết Report

1. **Phản ánh SOURCE CODE THỰC TẾ:** Chỉ ghi những gì thực sự đã làm trong mã nguồn. Không đoán, không ghi tính năng chưa code là "Done".
2. **Liệt kê File Chính Xác:** Ghi rõ file Tạo mới (Created), Chỉnh sửa (Modified), Xóa bỏ (Deleted).
3. **Minh Bạch Trạng Thái Verification:** 
   - Chỉ ghi `Typecheck: PASS` khi lệnh `npm run typecheck` thực sự thành công.
   - Chỉ ghi `Build: PASS` khi lệnh `npm run build` thực sự đóng gói thành công.
4. **Nêu Rõ Giới Hạn / Blockers:** Nếu Backend API chưa ready hoặc chưa merge JWT, phải ghi rõ trong mục Blockers/Limitations.

---

## 5. Report Template (Mẫu Chuẩn)

Các thành viên sao chép khung sau để tạo file report mới:

```markdown
# [Feature/Task Name]

**Developer:** [Tên Developer]  
**Date:** [YYYY-MM-DD]  
**Status:** [Done / In Progress / Blocked]

## 1. Task Summary

Mô tả ngắn gọn mục tiêu công việc, lý do thực hiện và phạm vi ảnh hưởng.

## 2. Đã Thực Hiện (Implementation Checklist)

- [x] Hạng mục 1...
- [x] Hạng mục 2...
- [ ] Hạng mục chưa làm...

## 3. Cấu Trúc File & Module

```text
src/features/<feature-name>/
├── components/
├── hooks/
├── services/
└── types.ts
```

## 4. Danh Sách Files Thay Đổi

### Created
- `src/features/<feature>/...`

### Modified
- `src/app/router.tsx`

### Deleted
- `src/pages/...`

## 5. Kiến Trúc & Luồng Dữ Liệu (Architecture & Data Flow)

Mô tả luồng từ Component -> Hook -> Service -> API Client -> API Endpoint.

## 6. Chi Tiết API Integration & Business Logic

- Danh sách API endpoints (`GET`, `PUT`, `POST`, `DELETE`).
- Quy tắc kiểm tra dữ liệu (Validation), phân quyền theo Role (Teacher/Student/Admin).

## 7. Verification Results

- **Typecheck:** PASS / FAIL
- **Build:** PASS / FAIL

## 8. Limitations & Blockers (Nếu có)

- Nêu rõ các giới hạn kỹ thuật hoặc phụ thuộc backend chưa hoàn tất.
```

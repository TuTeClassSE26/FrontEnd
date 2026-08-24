# Refactor `schedules`: lý do và thay đổi

## Vấn đề

- Hai teacher schedule pages có cùng một UI flow nhưng mỗi nơi tự giữ state và callback. Điều này dễ làm hai route lệch hành vi khi sửa.
- Schedule pages tự gọi profile API dù quyền teacher đã được `RoleGuard` kiểm soát.
- Hook tên `useTeacherSchedules` nhưng student cũng dùng.
- `schedules` import UI type từ `features/classes`, tạo dependency giữa hai feature không cần thiết.

## Thay đổi

- Tạo `TeacherScheduleScreen`: nơi ghép header, grid, create/edit/detail/status modal và quản lý teacher schedule flow dùng chung.
- `TeacherSchedulePage` và `TeacherClassSchedulePage` chỉ đọc `classId` từ URL rồi truyền callback điều hướng vào screen.
- Bỏ profile query khỏi `schedules`; route guard là nguồn phân quyền.
- Đổi `useTeacherSchedules` thành `useSchedules`.
- Dùng `ClassSwitcherTone` từ shared UI thay vì type của feature classes.
- Dùng chung `calculateAdjustedSlotTime` cho xử lý giờ bị trùng.

## Lưu ý filter lớp

- **Teacher:** luôn tải toàn bộ lịch tuần. Khi chọn lớp, `ScheduleGrid` giữ session của lớp đó bình thường và làm mờ các lớp khác. Không truyền `classId` vào calendar API ở teacher screen, vì sẽ làm mất các session mờ.
- **Student:** truyền `classId` vào calendar API để chỉ xem lịch của lớp được chọn.

## Không thay đổi

API endpoint/payload, route URL, cache namespace `['schedules', ...]`, và các chức năng tạo/sửa/xoá/huỷ/khôi phục session vẫn giữ nguyên.

## Kiểm chứng

Đã chạy lint, build và toàn bộ test suite; đồng thời có test bảo vệ kiến trúc và calendar filter.

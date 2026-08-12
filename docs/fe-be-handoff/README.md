# FE → BE handoff

Thư mục này là nơi FE mô tả phần đã triển khai, contract Backend đang tiêu thụ và phần Backend cần bổ sung để một luồng hoạt động hoàn chỉnh.

- **Owner (FE):** Huân
- **Consumer (BE):** Kiệt

Mỗi tài liệu chỉ mô tả một use case. Backend/OpenAPI là nguồn quyết định cuối cùng cho request và response; khi contract thay đổi, cập nhật Swagger trước rồi FE sinh lại generated types.

## Tài liệu hiện có

| Use case | Tài liệu | Trạng thái |
|---|---|---|
| Teacher Student List và chọn lớp | [TEACHER_STUDENT_LIST_FE_HANDOFF.md](./TEACHER_STUDENT_LIST_FE_HANDOFF.md) | Student List đã dùng API thật; API danh sách lớp của Teacher còn thiếu |


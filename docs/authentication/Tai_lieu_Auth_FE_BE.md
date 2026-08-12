# Tài liệu bàn giao Auth FE–BE

Tài liệu triển khai hiện hành được duy trì tại:

- [Authentication refactor report](../Report/authentication.md)
- [Password report](../Report/password.md)
- [Users profile report](../Report/users-profile.md)
- [Development report standard](../Report/README.md)
- [Frontend structure](../frontend-structure/frontend-project-structure.md)
- [API data flow](../frontend-structure/api-data-flow.md)

Nguồn contract ưu tiên:

1. Backend controller/models/validators.
2. Swagger live `http://localhost:8080/swagger/v1/swagger.json`.
3. Snapshot `openapi/openapi.json` và generated schema theo domain.

Frontend Auth chỉ gọi Backend thật; Auth runtime mode flag và mock chooser/inbox/callback đã được loại bỏ. Classes cũng đã dùng Backend thật; Notifications vẫn có mock riêng cho tới khi contract được công bố.

Auth email/full-name/register validation và pending context storage nằm trong `features/auth/utils/`. Password policy được Auth và Profile dùng chung qua `src/utils/passwordValidation.ts`; không import private utility chéo feature.

Google Identity Services dùng Web OAuth Client ID và nút chính thức `renderButton()`. Khi FE chạy qua Docker tại `http://localhost:8081`, giá trị này phải có trong **Authorized JavaScript origins**. Cấu hình **Authorized redirect URIs** không thay thế cho JavaScript origin của GIS button.

File `.docx` cùng thư mục là tài liệu lịch sử; khi có khác biệt, dùng Swagger live và các Markdown report trên. Auth giữ DTO/model/controller tách lớp như một ngoại lệ bảo mật; các feature khác dùng file phẳng `<use-case>.types.ts`. Generated schema vẫn theo domain Backend.

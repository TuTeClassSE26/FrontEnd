# Tài liệu bàn giao Auth FE–BE

Tài liệu triển khai hiện hành được duy trì tại:

- [Quy chuẩn kiến trúc frontend](../READMEv1.md)
- [Quy tắc cấu trúc feature](../FEATURE_STRUCTURE_RULES.md)
- [Contract đăng nhập lần đầu](FIRST_LOGIN_BE_CONTRACT.md)
- [Auth API hiện tại](../../src/features/auth/api/auth.api.ts)
- [Profile API hiện tại](../../src/features/profile/api/profile.api.ts)

Nguồn contract ưu tiên:

1. Backend controller/models/validators.
2. Swagger live `http://localhost:8080/swagger/v1/swagger.json`.
3. Snapshot OpenAPI do Backend cung cấp khi có; repository Frontend hiện chưa chứa `openapi/openapi.json`.

Frontend Auth chỉ gọi Backend thật; Auth runtime mode flag và mock chooser/inbox/callback đã được loại bỏ. Classes và Notifications cũng gọi Backend qua API của từng feature.

Auth email/full-name/register validation nằm trong `features/auth/utils/`; pending verification/reset context hiện được quản lý trong `features/auth/api/auth.api.ts`. Password policy được Auth và Profile dùng chung qua `src/shared/utils/passwordValidation.ts`; không import private utility chéo feature.

Google Identity Services dùng Web OAuth Client ID và nút chính thức `renderButton()`. Khi FE chạy qua Docker tại `http://localhost:8081`, giá trị này phải có trong **Authorized JavaScript origins**. Cấu hình **Authorized redirect URIs** không thay thế cho JavaScript origin của GIS button.

Tài liệu lịch sử và đường dẫn report cũ không được dùng làm bằng chứng triển khai. Khi có khác biệt, kiểm tra controller/DTO Backend và Swagger live; cấu trúc source Frontend tuân theo READMEv1 và quy tắc feature ở trên.

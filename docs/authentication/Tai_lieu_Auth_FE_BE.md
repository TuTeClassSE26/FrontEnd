# Tài liệu bàn giao Auth FE–BE

Tài liệu contract hiện hành được duy trì tại [Authentication report](../Report/authentication.md) và [Password report](../Report/password.md).

Các điểm bắt buộc khi tích hợp:

- JWT được trả trong JSON và gửi bằng Bearer header.
- Login/Google/refresh trả `AuthResponse`.
- Register trả `201` nhưng chưa tạo session.
- Email verification, forgot/reset password và logout trả `204 No Content`.
- Google account mới luôn là Student theo Backend hiện tại.
- Notifications chưa có API Backend và vẫn chạy mock.

File `.docx` cùng thư mục là tài liệu lịch sử của contract mock/cookie cũ; không dùng file đó làm nguồn triển khai. Swagger live và hai báo cáo Markdown trên là nguồn chính xác.

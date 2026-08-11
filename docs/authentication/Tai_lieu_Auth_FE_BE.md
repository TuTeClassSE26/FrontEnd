# Tài liệu bàn giao Auth FE–BE

Tài liệu contract hiện hành được duy trì tại [Authentication report](../Report/authentication.md) và [Password report](../Report/password.md).

Các điểm bắt buộc khi tích hợp:

- JWT được trả trong JSON và gửi bằng Bearer header.
- Login/Google/refresh trả `AuthResponse`.
- Register trả `201`, chưa tạo session, có `emailVerificationExpiresAt` và `resendAvailableAt`.
- Request email verification trả `{ tokenExpiresInMinutes, tokenExpiresAt, resendAvailableAt }`.
- Forgot password trả `{ otpExpiresInMinutes, otpExpiresAt, resendAvailableAt }`; reset password, verify email và logout trả `204 No Content`.
- Countdown gửi lại email/OTP phải dùng `resendAvailableAt` do Backend trả.
- Google login/register gửi thêm `role` khi user chọn role; Backend chỉ dùng role này khi Google account chưa tồn tại, còn user đã tồn tại thì dùng role trong DB.
- Notifications chưa có API Backend và vẫn chạy mock.

File `.docx` cùng thư mục là tài liệu lịch sử của contract mock/cookie cũ; không dùng file đó làm nguồn triển khai. Swagger live và hai báo cáo Markdown trên là nguồn chính xác.

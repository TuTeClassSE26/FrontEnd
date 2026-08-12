# Contract Backend — điều hướng đăng nhập lần đầu

FE chưa thay đổi điều hướng cho tới khi Backend bổ sung contract này.

Backend cần thêm `isFirstLogin: boolean` vào object `user` trong response của:

- `POST /api/auth/login`
- `POST /api/auth/google`

Quy ước:

- `true`: tài khoản vừa xác minh email hoặc vừa được Google tạo, chưa từng đăng nhập thành công.
- `false`: mọi lần đăng nhập thành công sau đó.
- Việc kiểm tra và cập nhật trạng thái phải nguyên tử ở Backend để đúng trên mọi trình duyệt, thiết bị và lần đăng nhập đồng thời.

Không để FE suy luận từ `createdAt`, localStorage hoặc dữ liệu Profile. Khi Swagger và source Backend đã cập nhật, FE sẽ dùng cờ này để đưa Student/Teacher lần đầu tới Profile, các lần sau tới Overview.

# Quy chuẩn Kiến trúc & Giao diện Frontend TuteClass (v1)

Tài liệu quy định các chuẩn mực kiến trúc, quy tắc phát triển và chuẩn hóa giao diện cho hệ thống TuteClass Frontend.

---

## 🎨 1. Quy chuẩn Giao diện Popup, Modal & Notification (Bắt buộc)

### 📍 Yêu cầu Căn giữa Màn hình (Centering Rule)
- **TẤT CẢ các Popup, Modal, Dialog, Hộp thoại xác nhận (ConfirmDialog) và Thông báo trong toàn bộ ứng dụng PHẢI LUÔN nằm ở vị trí TRUNG TÂM (Center) của trang web.**
- Cấm để Modal/Popup xuất hiện lệch lên trên (`top: 100px`) hoặc lệch cạnh màn hình làm mất cân đối giao diện.
- Quy tắc CSS toàn cục tại `src/styles/global.css` tự động ép căn trung tâm (`display: flex !important; align-items: center !important; justify-content: center !important;`) đối với toàn bộ các container hòm thư thoại (`.ant-modal-wrap`).

### ✨ Thẩm mỹ & Điểm nhấn (Aesthetics & Consistency)
1. **Nền & Viền**:
   - Bo tròn góc mềm mại (`border-radius: 20px`).
   - Nền màu giấy sáng sang trọng (`background: #fffdfb`), đường viền mỏng tinh tế (`border: 1px solid #efd8b6`).
2. **Độ sâu & Bóng đổ (Shadow)**:
   - Hiệu ứng bóng đổ tầng `box-shadow: 0 20px 50px rgba(7, 61, 123, 0.16)` tạo điểm nhấn chiều sâu cho Popup khi hiển thị đè lên nội dung trang.
3. **Tiêu đề (Header)**:
   - Phông chữ tiêu đề `var(--tc-font-heading)` chuẩn đậm (`font-weight: 800`), màu xanh tím than thương hiệu (`#073d7b`), có đường gạch phân cách mỏng bên dưới.
4. **Nút thao tác (Footer Actions)**:
   - Nút xác nhận chính dùng tone màu cam (`#ea580c`) hoặc navy (`#073d7b`), bo góc `10px`, chữ đậm `600`, hỗ trợ hiệu ứng chuyển màu mượt mà khi hover.

---

## 🏗️ 2. Quy chuẩn Kiến trúc Thư mục Feature

Tất cả các tính năng nghiệp vụ nằm trong `src/features/*` cần tuân thủ cấu trúc phân tầng tiêu chuẩn:

```text
features/<feature-name>/
├── api/          # Các endpoint API Client & kiểu dữ liệu DTO
├── components/   # Các UI Component phục vụ tính năng
├── hooks/        # Custom React & React Query hooks
├── pages/        # View trang chính kết nối Router
├── types/        # Định nghĩa kiểu dữ liệu TypeScript (Interfaces/Types)
└── utils/        # Helper functions & hàm xử lý logic phụ
```

---

## 🛡️ 3. Quy chuẩn Chất lượng & Trải nghiệm Người dùng (UX & Quality Rules)

1. **Responsive trên mọi thiết bị**: Đảm bảo tất cả các Modal, Popup và Bảng biểu hiển thị co giãn mượt mà trên cả Desktop, Tablet và Mobile.
2. **Trạng thái trực quan**: Mọi thao tác submit Form trên Popup phải có trạng thái chờ (`loading`), vô hiệu hóa nút trùng lặp (`disabled`) và thông báo phản hồi rõ ràng khi thành công/thất bại.
3. **Bảo mật & Clean Code**: Không ghi log các thông tin nhạy cảm (JWT Token, Mật khẩu, OTP) ra Console trình duyệt.

# FE Anti-Cheat — Chính sách ghi nhận và báo cáo

Ngày: 2026-09-13. Thay thế chính sách tự nộp sau hai lần vi phạm trong tài liệu Level 1 cũ.

## Student

- API thật: studentAttempts.api.ts chỉ gọi apiClient; không fallback giả count/submit khi API lỗi, kể cả development.
- useAttemptAntiCheat quản lý envelope, retry, tổng từ BE, hàng đợi warning và terminal thật.
- Một hành động có nhiều event dùng cùng incidentId; mỗi HTTP event có Idempotency-Key riêng. Retry giữ nguyên key và payload.
- Nhóm focus có cửa sổ cố định 2 giây; quay lại tab/focus hoặc vào lại fullscreen reset nhóm. Clipboard là hành động độc lập.
- Counter luôn hiển thị, bắt đầu từ 0. Không có hiển thị /2 hoặc ngưỡng tự nộp.
- Chỉ thêm warning khi action=WARNING, counted=true, countedViolationId chưa hiển thị trong lifecycle hiện tại.
- Event gộp hoặc replay không hiển thị warning mới. Không dùng incidentId làm ID warning vì BE có thể tính ID reuse ngoài cửa sổ thành lỗi mới.
- Response đến chậm không được giảm count, mở lại bài hoặc ghi đè draft.
- Lỗi mạng/5xx retry tối đa ba lần với backoff 1/2/4 giây; key/payload không đổi. Pending còn lại có thể thử lại bằng UI/reload.
- 4xx trừ 408/429 không retry tự động; hiện lỗi đồng bộ. Không tự tăng count vì API thất bại.
- Vi phạm không dừng autosave hoặc điều hướng kết quả. Manual submit/timeout/terminal thực vẫn giữ workflow.
- Manual submit đợi autosave; timeout gửi finalize để BE dùng answers đã commit, không bị chặn bởi late save.
- 409 submit phải đọc lại trạng thái, chỉ điều hướng kết quả nếu BE xác nhận bài đã kết thúc.

## Contract

POST /api/student/attempts/{attemptId}/violations

Header: Idempotency-Key: <uuid>

Body: { type, incidentId, clientOccurredAt? }

Response: { violationCount, limit: null, action, sessionStatus, submitReason, counted, countedViolationId }.

Các type giữ nguyên. Không gửi fields ngoài contract hoặc tự đặt count/status/reason. SessionStatus AUTO_SUBMITTED vẫn được đọc cho timeout và dữ liệu cũ.

## Teacher

Route: /teacher/assignments/:assignmentId/anti-cheat, nằm trong Teacher RoleGuard.

Từ danh sách bài thi chọn Báo cáo vi phạm. Bảng có Student, tổng lỗi, thống kê theo loại, trạng thái, lần vi phạm gần nhất và thời điểm nộp. Chọn Xem chi tiết để mở lịch sử; mở rộng dòng lịch sử để xem raw event thành phần. Có phân trang 20 dòng, loading/empty/error và Tải lại.

GET /api/assignments/{assignmentId}/anti-cheat-report?page=1&pageSize=20

GET /api/assignments/{assignmentId}/attempts/{attemptId}/violations?page=1&pageSize=20

Envelope: { items, totalCount, page, pageSize }. Chi tiết fields xem BackEnd/docs/ANTI_CHEAT_REPORTING.md.

Ví dụ: hai lần chuyển tab và một lần thoát fullscreen độc lập → tổng 3, TAB_SWITCH=2, FULLSCREEN_EXIT=1. Các blur đi kèm tab không làm tăng thêm tổng.

## Cấu trúc

- features/submissions/api/teacherAntiCheat.api.ts: HTTP.
- features/submissions/types/teacherAntiCheat.types.ts: DTO.
- features/submissions/hooks/teacher/useTeacherAntiCheatReport.ts: query.
- features/submissions/hooks/submissionQueryKeys.ts: keys Student và Teacher; giữ nguyên giá trị keys Student cũ.
- features/submissions/components/teacher/anti-cheat/: Container, Screen, History.
- features/submissions/pages/teacher/TeacherAntiCheatReportPage.tsx: route page.
- app/router/: lazy import và route theo role.
- shared/constants/routes.ts: public route helper để assignments tạo link, không import sâu vào submissions.

## Kiểm tra thủ công

1. Chạy BE đã migrate và FE từ source mới; đăng nhập Student có bài thi Published.
2. Start bài, xác nhận Vi phạm: 0.
3. Chuyển tab rồi quay lại; xác nhận một warning và tổng 1 dù có blur đi kèm.
4. Đóng warning, chuyển tab lần nữa rồi quay lại; tổng 2, vẫn làm bài được.
5. Vào fullscreen, thoát bằng thao tác riêng; tổng 3, vẫn sửa và autosave answers được.
6. Reload: answers đã lưu, count và deadline giữ nguyên.
7. Dùng Teacher quản lý lớp mở Báo cáo vi phạm: tổng 3, chuyển tab 2, thoát fullscreen 1; mở lịch sử xem event thành phần.
8. Nộp thủ công: bài kết thúc theo STUDENT_SUBMIT. Bài có essay vẫn chờ Teacher chấm.
9. Dùng attempt khác kiểm tra timeout: reason TIME_EXPIRED, không cộng lỗi muộn.
10. Retry request cùng key/payload: không tăng count; key cũ/payload khác: 409. Không đổi key khi retry.

## Giới hạn

Không có realtime Teacher, export Excel, trừ điểm tự động hoặc detector webcam/screen recording mới. Browser correlation là heuristic; các request tới BE quá xa nhau có thể nằm ngoài cửa sổ 2 giây. Warning là ghi nhận tín hiệu, không kết luận gian lận.

Không cần đổi port DB. Integration tests BE dùng PostgreSQL 5434 và database test riêng. Chưa chạy kiểm tra browser E2E thủ công; xem báo cáo bàn giao về build/test tự động.

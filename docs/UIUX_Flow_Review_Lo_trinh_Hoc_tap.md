# UI/UX FLOW REVIEW — XÂY DỰNG LỘ TRÌNH HỌC TẬP

> **Mục tiêu:** Review độ liền mạch giữa các page và sự hợp lý của nội dung/tương tác trong từng page, dựa trên 7 mockup đã cung cấp.  
> **Ưu tiên:** ít thao tác, không nhập lại, giữ ngữ cảnh, cho phép giáo viên kiểm soát đề xuất AI.  
> **Ngoài phạm vi:** design tokens, màu sắc, typography chi tiết, API/backend và test kỹ thuật.

## 1. Cấu trúc đề xuất: 3 page chính

`Thiết lập → Xây dựng lộ trình → Duyệt & giao`

| Page | Giáo viên cần đạt được | Nội dung hiển thị | Điều kiện chuyển tiếp |
|---|---|---|---|
| P1 — Thiết lập | Xác định ai học, học gì, mục tiêu/thời gian | Chọn mục đích + bộ trường điều kiện theo nhánh | Đủ đầu vào tối thiểu; bấm **Tạo đề xuất** |
| P2 — Xây dựng | Kiểm tra và điều chỉnh kế hoạch AI đề xuất | Tổng quan cố định; nội dung/bài học; phân bổ theo tuần; danh sách nhiệm vụ | Đề xuất đã tạo, cấu trúc hợp lệ; bấm **Xem trước & giao** |
| P3 — Duyệt & giao | Rà soát lần cuối và giao đúng đối tượng | Tóm tắt đối tượng, môn/phạm vi, lịch, số bài/nhiệm vụ, cảnh báo, phần thưởng tùy chọn | Bấm **Giao lộ trình**; phản hồi thành công và nơi xem lộ trình |

**Lưu ý:** Đây là 3 page trải nghiệm, không nhất thiết là 3 URL riêng. Ở P2, tab/panel chỉ dùng để tổ chức thông tin, không biến thành các bước bắt buộc. Nếu UI hiện hữu cần wizard, giữ một thanh tiến trình chung.

### 1.1 Hai nhánh vẫn chung một flow

- **Ôn tập theo giai đoạn:** P1 có lớp, môn, loại ôn tập, phạm vi chương/bài, thời gian, phạm vi học sinh. AI có thể đề xuất nhóm năng lực; chỉ yêu cầu giáo viên mở/chỉnh khi cần.
- **Củng cố/Nâng cao cá nhân:** P1 có lớp/học sinh, tóm tắt điểm mạnh/yếu và mục tiêu, thời gian. Hồ sơ năng lực là panel có thể mở rộng, không buộc sang page độc lập.
- P2/P3 dùng chung bố cục, đổi dữ liệu theo nhánh; các nhãn và bộ lọc không liên quan phải ẩn.

## 2. Checklist flow giữa các page

| ID | Điểm chuyển | Checklist nghiệm thu UX | Pass khi |
|---|---|---|---|
| F01 | Bắt đầu → P1 | [ ] Có thể chọn mục đích ngay tại vùng thiết lập, không cần một trang mở đầu riêng | Chọn mục đích làm thay đổi trường liên quan tại chỗ |
| F02 | Trong P1 | [ ] Đổi mục đích không làm mất dữ liệu còn hợp lệ | Lớp/môn/thời gian được giữ nếu vẫn tương thích; trường không tương thích được xử lý rõ ràng |
| F03 | P1 → P2 | [ ] Chỉ một CTA chính **Tạo đề xuất**; không có trang trung gian “Xem phân tích” | Sau khi tạo xong, vào thẳng workspace với dữ liệu đã sinh |
| F04 | P1 → P2 | [ ] Đang AI tạo kế hoạch có tiến trình/trạng thái dễ hiểu | Không màn hình trắng; khi lỗi có Retry; không phải nhập lại |
| F05 | P2 → P1 | [ ] Quay lại để sửa thiết lập không xóa thầm các chỉnh sửa ở P2 | Cảnh báo tác động và cho chọn giữ/hủy/tạo lại phù hợp |
| F06 | Trong P2 | [ ] Chuyển tab bài học/kế hoạch/nhiệm vụ không mất vị trí hoặc chỉnh sửa | Chuyển nội dung trực tiếp, không cần Next/Back mỗi mục |
| F07 | Trong P2 | [ ] Mở xem/sửa nhiệm vụ không rời workspace | Đóng drawer quay về đúng bài học, danh sách, bộ lọc trước đó |
| F08 | Trong P2 | [ ] Có thể sửa số buổi, số nhiệm vụ, độ khó và xem tổng hợp cập nhật | Các tổng số và cảnh báo đồng bộ, không để số liệu mâu thuẫn |
| F09 | P2 → P3 | [ ] Không yêu cầu duyệt lại từng bài nếu giáo viên không sửa | Có thể vào xem trước sau khi các lỗi chặn được xử lý |
| F10 | P3 → P2 | [ ] Nhấn “Chỉnh sửa” đưa về đúng vị trí cần sửa | Không phải tìm lại bài/nhiệm vụ từ đầu |
| F11 | P3 → Hoàn thành | [ ] Giao một lần, có chống bấm trùng và thông báo kết quả | Hiện rõ giao cho ai; thành công có đường dẫn xem lộ trình |
| F12 | Toàn luồng | [ ] Không yêu cầu nhập hai lần cùng lớp, môn, học sinh hoặc thời gian | Dữ liệu đã chọn tự điền và hiển thị nhất quán |
| F13 | Toàn luồng | [ ] Không có bước chỉ chứa “Xem thông tin” rồi “Tiếp tục” | Các thông tin tham khảo được gộp trong page liên quan |
| F14 | Toàn luồng | [ ] Có đường quay lại, lưu nháp hoặc thông báo mất thay đổi | Không mất công việc do chuyển page/đóng tab ngoài ý muốn |

## 3. Page P1 — Thiết lập đầu vào

**Mục đích:** Giáo viên mô tả nhu cầu bằng ít lựa chọn nhất để AI bắt đầu đề xuất.

### Bố cục
- **Header:** `Tạo lộ trình học tập`, mô tả ngắn, dấu tiến độ `1/3`.
- **Khối mục đích:** hai lựa chọn dạng card cùng một vị trí, không phải page riêng.
- **Khối trường chính:** form 1 hoặc 2 cột, thay đổi theo nhánh; ưu tiên thứ tự `Đối tượng → Nội dung → Mục tiêu/thời hạn`.
- **Panel phụ theo ngữ cảnh:** phân tích năng lực hoặc xem trước phạm vi kiến thức, chỉ hiện khi có dữ liệu/được mở.
- **Footer cố định:** Hủy / Tạo đề xuất (CTA chính).

### Checklist nội dung
- [ ] Có giải thích ngắn sự khác biệt giữa hai mục đích; không dùng mô tả dài.
- [ ] Ôn tập: lớp, môn, giai đoạn, chương/bài, thời hạn, cả lớp/chia nhóm/tùy chọn; đề xuất phân nhóm là phần mở rộng, không ép duyệt trước.
- [ ] Cá nhân: chọn học sinh, nêu điểm mạnh/yếu dưới dạng tóm tắt có căn cứ, chọn mục tiêu, thời hạn; chi tiết năng lực mở trong panel.
- [ ] Trường nào không bắt buộc có mặc định hợp lý hoặc nhãn “Tùy chọn”.
- [ ] Các lựa chọn phụ thuộc nhau được lọc tự động (môn của lớp, chương của môn), không cho chọn cấu hình không hợp lệ.
- [ ] Nếu đổi lớp/môn khiến các trường sau không hợp lệ, có thông báo ngắn và xóa đúng trường phụ thuộc.
- [ ] Không bắt người dùng phải mở trang phân tích riêng để tiếp tục.
- [ ] CTA bị vô hiệu có giải thích ngay cạnh trường còn thiếu; không báo lỗi chung chung.

### Review chuyển tiếp P1 → P2
- [ ] CTA nói rõ kết quả: **Tạo đề xuất lộ trình**, không chỉ “Tiếp tục”.
- [ ] Trong lúc tạo, thể hiện trạng thái đang xử lý; không khóa toàn bộ giao diện vô thời hạn.
- [ ] Tạo xong chuyển thẳng sang workspace P2, giữ thông tin lớp/học sinh, môn, mục tiêu và thời gian trong summary.

## 4. Page P2 — Workspace xây dựng lộ trình

**Mục đích:** Review toàn bộ kế hoạch AI đề xuất trên một không gian làm việc, chỉ sửa phần cần thiết. Đây là page trọng tâm, tránh tách thành ba màn hình chọn nội dung/phân bổ/nhiệm vụ.

### Bố cục
- **Header:** Tên lộ trình + chip thông tin `lớp/học sinh · môn · mục tiêu · thời hạn` và trạng thái `Bản nháp`.
- **Sidebar trái:** Danh sách tuần/bài học (hoặc phân đoạn phù hợp) có chọn nhanh và số nhiệm vụ.
- **Vùng chính:** tab **Nội dung học tập | Phân bổ kế hoạch | Nhiệm vụ**; có thể dùng các section liên kết nếu dễ đối chiếu hơn tab. Giữ một vùng nhìn tổng thể luôn sẵn.
- **Panel phải hoặc drawer:** xem đề/chỉnh đề, cấu hình nhiệm vụ, tạo bổ sung bằng AI, tùy chọn nâng cao; đóng lại vẫn giữ context.
- **Thanh tổng quan/summary dễ thấy:** tổng bài, số buổi, số nhiệm vụ, tuần còn thiếu/quá tải, cảnh báo.
- **Footer:** Quay lại thiết lập / Lưu nháp / **Xem trước & giao**.

### Checklist nội dung và thao tác
- [ ] Mặc định vào P2 thấy ngay kế hoạch AI đã đề xuất, không phải nhấn “Xem bản nháp” lần nữa.
- [ ] Danh sách bài học cho biết bài nào thuộc chương nào, đã chọn hay chưa, lượng nhiệm vụ đi kèm.
- [ ] Phân bổ tuần/buổi hiển thị gắn với bài học, không làm giáo viên khó đối chiếu giữa hai phần.
- [ ] Thay đổi số buổi/số nhiệm vụ cập nhật tổng quan và hiển thị ảnh hưởng trước khi áp dụng nếu thay đổi lớn.
- [ ] AI gợi ý và nội dung do giáo viên điều chỉnh có nhãn phân biệt, nhưng không lạm dụng badge.
- [ ] Nhiệm vụ có tên, topic, độ khó, cách làm, nguồn; thao tác xem/sửa/xóa dễ tìm.
- [ ] Các thao tác thường dùng làm trực tiếp trên list; drawer chỉ khi cần nội dung dài hoặc cấu hình nâng cao.
- [ ] Tạo thêm nhiệm vụ AI ở đúng bài đang chọn; kết quả trả về đúng danh sách; có thể xem trước trước khi thêm.
- [ ] Khi thay đổi bài hoặc tab, giữ bộ lọc, vị trí cuộn và chỉnh sửa đã lưu/đang chờ lưu.
- [ ] Có bulk action hợp lý cho nhiệm vụ, không bắt sửa 20 dòng từng cái nếu cùng một thay đổi.
- [ ] Cảnh báo thiếu bài, quá tải tuần, nhiệm vụ không đủ tiêu chí đặt ngay tại khu vực gây lỗi và có lối dẫn đến nơi sửa.
- [ ] Không yêu cầu người dùng nhấn “Tiếp tục” chỉ để sang tab tiếp theo trong P2.
- [ ] Có điểm dừng rõ ràng cho trạng thái chưa lưu trước khi rời workspace.

### Checklist overlay trong P2
- [ ] **Xem/sửa đề:** đọc đầy đủ đề, đáp án và metadata cần thiết; đóng về đúng nhiệm vụ.
- [ ] **Chọn cách làm:** thay đổi trong panel ngắn hoặc inline; không mở page mới.
- [ ] **AI tạo bài tập:** topic/độ khó/số lượng lấy mặc định từ bài hiện tại; giáo viên chỉ điều chỉnh điểm khác biệt.
- [ ] **Chỉnh mục tiêu/phân bổ:** không lặp nguyên form P1; chỉ mở đúng phần cần sửa.
- [ ] **Xóa:** có undo hoặc xác nhận khi tác động lớn; danh sách/tổng số cập nhật đúng.

### Review chuyển tiếp P2 → P3
- [ ] Nhấn **Xem trước & giao** mở tổng quan cuối cùng, không tạo lộ trình mới lần nữa.
- [ ] Nếu có lỗi chặn, nêu rõ lỗi nào và nút đi thẳng tới vị trí sửa; cảnh báo không chặn có thể xác nhận tiếp.
- [ ] P3 phải phản ánh chính xác nội dung đã được chỉnh trong P2.

## 5. Page P3 — Duyệt & giao

**Mục đích:** Trước khi giao, giáo viên nhìn được người nhận, nội dung học và khối lượng công việc để tự tin xác nhận.

### Bố cục
- **Phần đầu:** `Xem trước & giao lộ trình` + tên lộ trình.
- **Cột thông tin chính:** người nhận (lớp / nhóm / cá nhân), phạm vi học tập, tổng số bài, số tuần/buổi/nhiệm vụ, mục tiêu và mốc bắt đầu.
- **Timeline tóm tắt:** các tuần/giai đoạn, bài học, số lượng nhiệm vụ; link `Chỉnh sửa` dẫn đúng section P2.
- **Phần tùy chọn gấp gọn:** cài đặt phần thưởng (nếu bật), không mặc định chiếm không gian chính.
- **Footer:** Quay lại chỉnh sửa / **Giao lộ trình**.

### Checklist nội dung và hành vi
- [ ] Người nhận và thời điểm áp dụng là hai thông tin nổi bật, không thể nhầm.
- [ ] Tổng số bài/buổi/nhiệm vụ và mục tiêu đúng với P2.
- [ ] Chi tiết có thể xem khi cần, không bắt mở hết từng tuần để duyệt.
- [ ] Phần thưởng mặc định là tùy chọn, có thể bỏ qua hoàn toàn mà vẫn giao được.
- [ ] Mỗi phần có `Chỉnh sửa` về đúng vùng P2, trở lại P3 vẫn giữ phần đã duyệt.
- [ ] Cảnh báo được phân biệt rõ: lỗi không cho giao và lưu ý có thể tiếp tục.
- [ ] CTA chỉ một hành động chính `Giao lộ trình`; chống double submit.
- [ ] Sau giao: thông báo rõ thành công/thất bại; nếu thành công có `Xem lộ trình` hoặc `Về danh sách lộ trình`.
- [ ] Nếu thất bại, người dùng có thể thử lại mà không mất nội dung bản nháp.

## 6. Những bước cần gộp/bỏ so với mockup

| Trong mockup | Xử lý đề xuất | Lý do UX |
|---|---|---|
| Trang chọn mục đích riêng | Gộp vào đầu P1 | Một lựa chọn không cần một page |
| Chọn lớp, giai đoạn, phạm vi tách trang | Gộp form có điều kiện tại P1 | Tránh nhiều lần Next |
| Trang xem năng lực riêng cho cá nhân | Tóm tắt inline, chi tiết mở panel | Giữ ngữ cảnh thiết lập |
| Trang đề xuất nhóm riêng | Hiện tùy chọn trong P1 hoặc panel tại P2 | Không ép tất cả giáo viên duyệt nhóm |
| Trang “Xem bản nháp” trước khi xây dựng | Vào trực tiếp P2 với kế hoạch đã sinh | Tránh xem hai lần cùng một kết quả |
| Chọn nội dung / Phân bổ / Đề xuất nhiệm vụ thành 3 bước | Gộp workspace P2 | Sửa và đối chiếu liên tục, ít chuyển trang |
| Cấu hình thưởng là bước bắt buộc | Thu gọn trong P3 | Không cản trở giao lộ trình |
| Trang xác nhận thành công toàn màn hình | Trạng thái thành công ngắn + link điều hướng | Hoàn tất rõ ràng, không thêm bước |

## 7. Các tình huống cần chạy thử trong prototype

- [ ] **T1 — Ôn tập nhanh:** chọn lớp, môn, giai đoạn → AI sinh → không sửa → giao. Không được gặp page trung gian vô nghĩa.
- [ ] **T2 — Ôn tập có chỉnh:** chọn lớp → AI phân nhóm → chỉnh một nhóm → thay đổi 1 tuần và 2 nhiệm vụ → giao; không mất context.
- [ ] **T3 — Cá nhân:** chọn học sinh → nhìn năng lực → chọn mục tiêu → AI sinh → sửa nhiệm vụ yếu → giao; không quay lại nhập học sinh.
- [ ] **T4 — Đổi phạm vi:** từ P2 quay P1 đổi chương; giải thích được phần nào phải tạo lại, phần nào giữ nguyên.
- [ ] **T5 — AI lỗi:** P1 tạo đề xuất lỗi; thử lại trên cùng dữ liệu, không bắt đầu lại.
- [ ] **T6 — Chỉnh sâu:** P2 mở sửa đề → đổi cách làm → thêm AI 2 nhiệm vụ → đóng drawer; vẫn ở đúng bài và có tổng mới.
- [ ] **T7 — Lỗi khi duyệt:** P3 phát hiện quá tải tuần; click cảnh báo quay đúng tuần P2, sửa xong về P3.
- [ ] **T8 — Rời giữa chừng:** có thay đổi chưa lưu; hệ thống cho lưu/ở lại, không mất dữ liệu thầm lặng.

## 8. Quy tắc quyết định Pass/Fail

**PASS** khi:
1. Giáo viên hiểu ngay mục đích của page và hành động tiếp theo.
2. Không có trang chỉ để xem hoặc bấm Next; các bước độc lập chỉ giữ khi có quyết định đáng kể.
3. Thông tin từ page trước được mang sang page sau và hiển thị đúng chỗ.
4. Khi quay lại/sửa, người dùng được trả về đúng ngữ cảnh và không mất dữ liệu ngoài ý muốn.
5. Giáo viên có thể chấp nhận phần lớn đề xuất AI mà không phải đi qua mọi cấu hình chi tiết.
6. Có thể xem đủ thông tin cốt lõi trước khi giao mà không phải mở nhiều modal.

**FAIL** nếu gặp một trong các lỗi:
- Bị yêu cầu nhập lại lớp/học sinh/mục tiêu đã chọn.
- Một thao tác phổ biến cần mở nhiều lớp modal liên tiếp.
- Đổi tab/page làm mất chọn bài, vị trí hoặc bản chỉnh sửa.
- Không hiểu nút Next sẽ dẫn đến đâu hoặc tạo ra hành động gì.
- Số nhiệm vụ/tuần ở P2 khác tóm tắt ở P3.
- Không thể sửa nhanh thông tin ở P3 mà phải bắt đầu wizard từ đầu.

## 9. Checklist tối giản dùng khi review từng page

Sao chép checklist này cho từng frame Figma:

- [ ] **Mục đích:** Page này phục vụ quyết định nào? Nếu bỏ page có mất quyết định quan trọng không?
- [ ] **Đầu vào:** Dữ liệu gì từ page trước phải được giữ/hiển thị?
- [ ] **Vùng nội dung:** Các block được xếp theo mức quan trọng và theo thứ tự thao tác chưa?
- [ ] **Thao tác chính:** Có một CTA rõ ràng? Có thao tác nào hoàn thành ngay tại page thay vì chuyển đi không?
- [ ] **Thao tác phụ:** Xem chi tiết/sửa/tùy chọn nâng cao có làm gián đoạn flow không?
- [ ] **Trạng thái:** Nếu chưa có dữ liệu, AI đang chạy, lỗi, hoặc chỉnh sửa dở thì UX có rõ không?
- [ ] **Chuyển tiếp:** Sau CTA đi đâu, mang dữ liệu gì, có loading/feedback gì?
- [ ] **Quay lại:** Có giữ ngữ cảnh và không mất dữ liệu không?
- [ ] **Bỏ bớt:** Có thể loại bỏ một click, một field, một modal hoặc một trang không?

---

> **Kết luận thiết kế:** P1 nhập đủ đầu vào → P2 AI làm trước, giáo viên chỉ sửa ngoại lệ → P3 xem trước và giao. Đánh giá chất lượng bằng sự liền mạch của công việc, không phải số lượng màn hình hay số tính năng xuất hiện trên mỗi frame.

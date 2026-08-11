# Nghiên cứu Frontend cho chức năng Create Class

> Trạng thái: nghiên cứu UI và chuẩn bị kiến trúc FE, chưa triển khai. Backend hiện chỉ có skeleton `/api/classes`, chưa có endpoint, request DTO, response DTO hoặc validator cho Create Class.

## 1. Mục tiêu

- Xác định vị trí và hình thức hiển thị chức năng “Tạo lớp”.
- Kế thừa đúng Lam theme của nguồn tham chiếu và design token dự án hiện tại.
- Đề xuất cấu trúc form, validation, loading/error/success.
- Chuẩn bị hướng tích hợp API nhưng không chốt payload thay Backend.
- Chỉ bắt đầu code production khi Swagger của Backend có endpoint Create Class và endpoint lấy danh sách môn học.

## 2. Nguồn đã nghiên cứu

| Nguồn | Kết quả liên quan |
| --- | --- |
| `Reports.docx` | SRS xác định Create Class thuộc Module 2 – Class Management và actor là Teacher; Teacher Overview là điểm vào quản lý lớp |
| `KietTuteClassFE/Reports.docx` | Có cùng nhóm nội dung nghiệp vụ Class Management; không có contract HTTP hoặc payload Create Class |
| `KietTuteClassFE/MainFlow.txt` | Gợi ý form có tên lớp, ảnh lớp, môn, khối lớp và hình thức học/link online |
| `teacher-overview-redesign/pages/overview.html` | Drawer “Lớp của tôi” có các thẻ lớp dạng giấy ghi chú và action “+ Thêm lớp” |
| `teacher-overview-demo-lam-style.png` | Nguồn tham chiếu bố cục Teacher workspace và Lam theme |
| `teacher-overview-redesign/styles/theme-lam.css` | Token màu kem, navy, cam; radius lớn và shadow mềm |
| Backend `ClassEntity` | DB hiện có `TeacherId`, `SubjectId`, `ClassName`, `Description`, `FeeType`, `FeeAmount`, `Status` |
| Backend `ClassesController`/`ClassService` | Chỉ là skeleton, chưa có Create endpoint hoặc DTO |

Điểm quan trọng: prototype hiện chỉ có nút “+ Thêm lớp”, chưa có form hoặc JavaScript xử lý Create Class. Vì vậy thiết kế form dưới đây là đề xuất nghiên cứu, không phải contract đã được duyệt.

## 3. Kết luận từ SRS và prototype

- Chỉ Teacher được tạo lớp.
- Điểm vào phù hợp là Teacher Overview → bộ chọn lớp/drawer “Lớp của tôi” → “+ Thêm lớp”.
- Tạo lớp, tạo lời mời và tạo lịch là các luồng khác nhau trong SRS; không nên ép lịch học hoặc invitation vào request Create Class đầu tiên.
- Sau khi tạo lớp thành công, FE nên mở lớp vừa tạo và đưa ra bước tiếp theo: thiết lập lịch hoặc tạo link/mã mời.
- SRS không cung cấp chi tiết field, giới hạn ký tự, enum, endpoint hoặc response cho Create Class.

Business rules Class Management liên quan đến thiết kế sau create:

- `CLS-BR001`: một lớp chỉ có một giáo viên được gán tại một thời điểm.
- `CLS-BR002`–`CLS-BR004`: học sinh tham gia bằng invitation/enrollment hợp lệ; link hết hạn hoặc bị thu hồi không được dùng.
- `CLS-BR005`: một học sinh không được ghi danh trùng trong cùng lớp.
- `CLS-BR008`–`CLS-BR009`: lớp đóng không nhận học sinh mới; mở lại mới có thể tiếp tục enrollment.
- `CLS-BR010`: chỉ giáo viên được gán mới quản lý thành viên lớp.

Các rule này củng cố việc Backend phải lấy Teacher từ JWT và việc invitation/enrollment phải là module riêng sau Create Class.

## 4. Hướng UI đề xuất

### 4.1 Route và điểm vào

Route dự kiến:

```text
/teacher/classes/new
```

Route phải nằm trong `RequireRole role="teacher"`. Action “+ Thêm lớp” trong drawer điều hướng tới route này. Không dùng modal nhỏ vì form có nhiều nhóm dữ liệu và cần hoạt động tốt trên màn hình thấp/mobile.

### 4.2 Bố cục desktop

```text
TeacherHeader
┌────────────────────────────────────────────────────────────┐
│ ← Quay lại lớp học     Tạo lớp học mới                    │
│    Thêm thông tin cơ bản; lịch và lời mời làm sau          │
├───────────────────────────────┬────────────────────────────┤
│ Form chính                    │ Xem trước thẻ lớp          │
│ - Thông tin cơ bản            │ - Ảnh/màu lớp              │
│ - Hình thức học (chờ BE)      │ - Tên lớp                  │
│ - Học phí                     │ - Môn/khối/hình thức       │
│ - Mô tả                       │ - Trạng thái dự kiến       │
├───────────────────────────────┴────────────────────────────┤
│ Hủy                                      Tạo lớp học       │
└────────────────────────────────────────────────────────────┘
```

- Container tối đa khoảng `1180–1240px`.
- Form và preview theo tỷ lệ khoảng `65/35`.
- Mobile dưới `900px`: một cột, preview chuyển xuống dưới hoặc thu gọn.
- Trang cuộn dọc; action footer có thể sticky nhưng không che validation message.

### 4.3 Lam theme cần giữ

| Token | Giá trị tham chiếu | Cách dùng |
| --- | --- | --- |
| Background | `#fffaf1` | Nền workspace |
| Surface | `#ffffff` | Card/form |
| Navy | `#0b2f66` | Heading, primary text, nút chính mặc định |
| Orange | `#ff5c00` | Accent, active state, focus và success CTA |
| Orange soft | `#fff0e2` | Hover/selected/helper panel |
| Border | `#ecd9bd` | Border card/input |
| Muted | `#7d8aa0` | Placeholder/helper text |
| Radius | `16–24px` | Card, input group và modal |
| Shadow | `0 24px 70px rgba(15,47,102,.08)` | Card chính |

- Heading dùng Plus Jakarta Sans; nội dung dùng Inter.
- Input cao khoảng `48px`, label navy, focus border cam.
- Nút chính navy và chuyển cam khi hover giống Auth hiện tại.
- Card preview có thể kế thừa hình thức giấy ghi chú của `.note-tab`, nhưng không sao chép HTML/JS prototype vào `src`.
- Dùng token `--tc-color-paper`, `--tc-color-ink`, `--tc-color-accent` đang có trong `src/shared/styles/main.css` thay vì thêm màu hard-code rải rác.

## 5. Trường dữ liệu nghiên cứu

### 5.1 Trường có cơ sở từ Backend hiện tại

| Trường UI | Trường DB hiện có | Đề xuất UI | Trạng thái contract |
| --- | --- | --- | --- |
| Tên lớp | `ClassName` | Input bắt buộc | Có trong entity, chưa có DTO |
| Môn học | `SubjectId` | Select/search bắt buộc | Có trong entity, chưa có endpoint lấy môn |
| Mô tả | `Description` | Textarea tùy chọn | Có trong entity |
| Loại học phí | `FeeType` | Select/radio | Có trong entity nhưng chưa biết enum |
| Mức học phí | `FeeAmount` | Currency number input | Có trong entity, precision `12,2` |
| Trạng thái | `Status` | Không cho nhập ở bước đầu | Nên do Backend gán mặc định |
| Giáo viên | `TeacherId` | Không có field trên form | Phải lấy từ JWT, FE không gửi tùy ý |

### 5.2 Trường chỉ xuất hiện trong tài liệu ý tưởng

| Trường | Nguồn | Vấn đề cần Backend quyết định |
| --- | --- | --- |
| Ảnh lớp | `MainFlow.txt` | Entity chưa có `ImageUrl`; cần storage endpoint và DB field |
| Khối lớp | `MainFlow.txt` | Entity chưa có `GradeLevel`; cần enum/danh mục và migration |
| Hình thức học | `MainFlow.txt` | Entity chưa có `LearningMode`; cần enum `Online/Offline/Hybrid` nếu nghiệp vụ duyệt |
| Link học online | `MainFlow.txt` | Cần quy định lưu ở Class, Schedule hay Session; không nên tự đưa vào payload |
| Địa điểm học | Suy ra từ hình thức offline | Chưa có trong entity/contract |

Không triển khai hoặc gửi các trường ở bảng 5.2 cho tới khi Backend chốt contract.

## 6. Validation FE đề xuất

Đây là validation UX dự kiến; Backend phải quyết định giới hạn cuối cùng và validate lại.

| Trường | Validation đề xuất | Cơ sở |
| --- | --- | --- |
| Tên lớp | Trim, gộp khoảng trắng; bắt buộc; 2–255 ký tự; chặn ký tự điều khiển và dữ liệu chỉ có khoảng trắng | DB `ClassName` required, max 255 |
| Tên lớp trùng | Hiển thị lỗi field khi Backend trả `409` | DB unique index `(TeacherId, ClassName)` |
| Môn học | Bắt buộc chọn `subjectId` hợp lệ; không gửi tên môn thay UUID | DB foreign key `SubjectId` |
| Mô tả | Trim; tùy chọn; đề xuất giới hạn UI 1000 ký tự, chờ BE xác nhận | DB hiện là text không giới hạn cụ thể |
| Loại học phí | Bắt buộc nếu Backend giữ field; chỉ nhận enum do Swagger cung cấp | DB max 30, chưa có enum |
| Mức học phí | Số không âm; tối đa 2 chữ số thập phân; giới hạn theo precision `12,2` | DB precision `12,2` |
| Ảnh lớp | Chờ contract; nếu có, đề xuất JPG/PNG/WEBP và tối đa 5MB | Chưa có endpoint/DB field |
| Khối lớp | Chỉ nhận giá trị từ enum/danh mục Backend | Chưa có contract |
| Hình thức học | Chỉ nhận enum Backend; validate link/địa điểm theo mode | Chưa có contract |

Các tình huống chung cần xử lý:

- Form để trống hoặc chỉ có khoảng trắng.
- Dữ liệu bị sửa bằng DevTools.
- Double-click/double-submit.
- Subject đã bị khóa/xóa trong khi form đang mở.
- Tên lớp trùng của cùng giáo viên.
- Hết phiên, sai role hoặc tài khoản Teacher không hợp lệ.
- Vượt giới hạn lớp theo subscription nếu Backend áp dụng.
- Lỗi mạng, timeout, `5xx` và response sai contract.

## 7. Loading, error và success

### Loading

- Khi tải subject options: hiển thị skeleton/spinner trong select; không khóa các field độc lập.
- Khi submit: khóa nút submit và các thao tác gây gửi lại; nút hiển thị “Đang tạo lớp…”.
- Không xóa dữ liệu form khi request đang chạy hoặc thất bại.

### Error

| Lỗi dự kiến | Hành vi FE |
| --- | --- |
| `400` validation | Ánh xạ `ProblemDetails.errors` vào đúng field; lỗi chung đặt ở đầu form |
| `401` | Axios thử refresh một lần; thất bại thì về login |
| `403` | Hiển thị chỉ Teacher được tạo lớp và về Teacher workspace |
| `409` | Hiển thị “Tên lớp đã tồn tại” tại field tên lớp |
| `413` nếu upload ảnh | Hiển thị ảnh vượt giới hạn, giữ các field khác |
| Lỗi mạng/timeout | Alert có nút thử lại; giữ nguyên form |
| `5xx` | Thông báo lỗi hệ thống, không giả thành validation |
| Response thiếu `classId` | Không chuyển route; báo response không hợp lệ |

### Success

- Hiển thị toast “Tạo lớp thành công”.
- Invalidate React Query key `['classes']`.
- Xóa draft cục bộ nếu có.
- Điều hướng tới route chi tiết lớp do Backend/Router chốt, dự kiến `/teacher/classes/{classId}`.
- Tại trang tiếp theo mới đề xuất “Thiết lập lịch học” và “Tạo lời mời”, không tự gửi hai request này trong Create Class.

## 8. Kiến trúc FE dự kiến

```text
src/
├─ features/classes/
│  ├─ components/CreateClassForm.tsx
│  ├─ components/ClassPreviewCard.tsx
│  ├─ hooks/useCreateClass.ts
│  ├─ services/classesApi.ts
│  ├─ types.ts
│  └─ validation.ts
├─ pages/teacher/CreateClassPage.tsx
└─ app/router.tsx

tests/
├─ features/classes/createClassValidation.test.ts
├─ features/classes/classesApi.test.ts
└─ pages/teacher/CreateClassPage.test.tsx
```

Luồng dự kiến:

```text
CreateClassPage
  → CreateClassForm
  → validate/normalize
  → useCreateClass (React Query mutation)
  → classesApi.createClass
  → apiClient (Bearer + refresh)
  → Backend
  → invalidate ['classes']
  → class detail / setup next step
```

Không gọi Axios trực tiếp trong Page; giữ Page → feature hook/service → shared apiClient như Auth/Profile hiện tại.

## 9. API Create Class đề xuất để thảo luận với Backend

Backend hiện chưa có endpoint, vì vậy phần này không phải contract production.

### Phương án tối thiểu phù hợp entity hiện tại

```http
POST /api/classes
Authorization: Bearer <accessToken>
Content-Type: application/json
```

Request đề xuất:

```json
{
  "className": "Toán 9A",
  "subjectId": "uuid",
  "description": "Lớp ôn tập Toán lớp 9",
  "feeType": "Monthly",
  "feeAmount": 800000
}
```

Không gửi:

- `teacherId`: Backend lấy từ JWT.
- `status`: Backend đặt mặc định.
- `createdAt`, `updatedAt`, `isDeleted`.
- Ảnh lớp, khối lớp, hình thức học hoặc link online trước khi có schema.

Response `201 Created` đề xuất:

```json
{
  "classId": "uuid",
  "className": "Toán 9A",
  "subjectId": "uuid",
  "subjectName": "Toán",
  "description": "Lớp ôn tập Toán lớp 9",
  "feeType": "Monthly",
  "feeAmount": 800000,
  "status": "Active",
  "createdAt": "2026-08-11T00:00:00Z"
}
```

Backend cũng cần endpoint/danh mục để FE không hard-code môn học, ví dụ:

```text
GET /api/subjects?status=active
```

Nếu có ảnh lớp, nên cân nhắc tạo lớp bằng JSON trước rồi upload riêng bằng multipart, thay vì trộn toàn bộ form vào một multipart request. Quyết định cuối cùng thuộc Backend và Swagger.

## 10. Câu hỏi bắt buộc cần Backend chốt

1. Endpoint Create Class và response chính xác là gì?
2. TeacherId lấy từ JWT và endpoint có `[Authorize(Roles = "Teacher")]` hay policy nào?
3. `FeeType` nhận những giá trị nào; tiền tệ và trường hợp lớp miễn phí xử lý ra sao?
4. `Status` mặc định là `Draft`, `Active` hay giá trị khác?
5. Endpoint lấy danh sách Subject ở đâu; Teacher chỉ được chọn môn đã được duyệt hay mọi môn active?
6. `ClassName` có chuẩn hóa case/Unicode trước unique check không?
7. Có giới hạn số lớp theo subscription không; mã lỗi nào khi vượt giới hạn?
8. Ảnh lớp, khối lớp và hình thức học có được thêm vào schema hay loại khỏi form?
9. Link online thuộc Class, SchedulePattern hay ClassSession?
10. Sau create có tự tạo invitation/schedule mặc định không?
11. Error có tiếp tục dùng `ProblemDetails { status, title, errors }` không?
12. Có yêu cầu idempotency key để chống tạo trùng do retry mạng không?

## 11. Test dự kiến khi có contract

| Nhóm | Trường hợp | Mong đợi |
| --- | --- | --- |
| Route guard | Guest/Student mở `/teacher/classes/new` | Bị chặn; chỉ Teacher truy cập |
| Validation | Tên trống, quá dài, chỉ khoảng trắng | Không gửi request; lỗi đúng field |
| Subject | Chưa chọn, UUID bị sửa, subject không còn active | Chặn FE hoặc hiển thị lỗi BE |
| Fee | Âm, quá precision, sai enum | Chặn dữ liệu sai |
| Submit | Click liên tục | Chỉ một request Create Class |
| Payload | Form hợp lệ | Không gửi `teacherId`, `status` hoặc field ngoài contract |
| Success | Backend trả `201` hợp lệ | Toast, invalidate classes, chuyển đúng class |
| Duplicate | Backend trả `409` | Lỗi tại tên lớp, giữ form |
| Auth | `401` rồi refresh thành công/thất bại | Retry một lần hoặc về login |
| Network/5xx | Request thất bại | Giữ dữ liệu và cho retry |
| Contract | Response thiếu `classId` | Không điều hướng, báo response lỗi |
| Responsive | Desktop/tablet/mobile 375px | Không cắt form; action và lỗi dễ thao tác |

## 12. Điều kiện để bắt đầu triển khai

- Swagger có `POST /api/classes` và schema request/response.
- Backend chốt enum `FeeType`, `Status` và validation.
- Có endpoint lấy Subject hoặc thống nhất dữ liệu danh mục.
- Có quyết định chính thức về ảnh lớp, khối lớp và hình thức học.
- Có mã lỗi duplicate, permission, class limit và validation.
- FE generate lại `openapi/openapi.json` và `src/shared/api/generated/schema.d.ts` trước khi viết service.

Cho tới khi các điều kiện trên hoàn tất, FE chỉ nên dựng wireframe/form prototype không gửi dữ liệu production; không tạo mock contract khác với Backend rồi coi đó là contract thật.

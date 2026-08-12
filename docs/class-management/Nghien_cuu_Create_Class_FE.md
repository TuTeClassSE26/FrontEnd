# UI Create Class phía Frontend

> Trạng thái cập nhật ngày 12/08/2026: UI mock đã hoàn thành và được chuẩn hóa theo feature flow. Chức năng chưa gọi Backend vì Backend chưa công bố endpoint và JSON contract Create Class trong Swagger.

## 1. Phạm vi đã triển khai

- Route: `/teacher/classes/new`.
- Chỉ người dùng có role `teacher` truy cập được nhờ route nằm trong `RequireRole role="teacher"`.
- CTA **Tạo lớp** nằm trong Teacher header, trước chuông thông báo.
- Form chỉ có ba trường đã chốt: tên lớp, môn học và mô tả.
- Preview thẻ lớp cập nhật trực tiếp theo dữ liệu người dùng nhập.
- Có loading, chống gửi nhiều lần, lỗi trùng tên, lỗi mạng và màn hình thành công.
- Có tự lưu và khôi phục bản nháp trong cùng phiên trình duyệt.
- Có giao diện responsive: desktop hai cột; dưới `900px` chuyển thành một cột.

Không triển khai ảnh lớp, khối lớp, học phí, hình thức học, lịch học hoặc lời mời học sinh trong phiên bản này.

## 2. Kiến trúc và luồng file

```text
src/routes/AppRoutes.tsx
  → src/pages/teacher/CreateClassPage.tsx
  → src/features/classes/hooks/useCreateClassFlow.tsx
      ├→ src/features/classes/components/CreateClassScreen.tsx
      │   ├→ CreateClassForm.tsx
      │   └→ ClassPreviewCard.tsx
      └→ useCreateClass.ts → classesApi.ts → create-class.types.ts + utils/
```

Các file liên quan:

| File | Trách nhiệm |
| --- | --- |
| `src/layouts/TeacherLayout.tsx` | Hiển thị CTA **Tạo lớp** trong Teacher workspace |
| `src/routes/AppRoutes.tsx` | Khai báo route con `classes/new` bên trong Teacher guard |
| `src/pages/teacher/CreateClassPage.tsx` | Gọi `useCreateClassFlow` và truyền controller vào `CreateClassScreen` |
| `src/features/classes/components/CreateClassScreen.tsx` | Render form, preview, banner và success UI từ controller props |
| `src/features/classes/components/CreateClassScreen.css` | Lam theme, layout hai cột và responsive |
| `src/features/classes/components/CreateClassForm.tsx` | Render ba field, lỗi field, action và công cụ mock |
| `src/features/classes/components/ClassPreviewCard.tsx` | Render preview an toàn bằng React, không dùng raw HTML |
| `src/features/classes/hooks/useCreateClassFlow.tsx` | Điều phối form, draft, validation, submit, log, Hủy, success và navigation |
| `src/features/classes/hooks/useCreateClass.ts` | Đóng gói React Query mutation |
| `src/features/classes/services/classesApi.ts` | Dịch vụ mock chờ khoảng 800 ms, không import `apiClient` |
| `src/features/classes/utils/classValidation.ts` | Chuẩn hóa và kiểm tra toàn bộ input |
| `src/features/classes/utils/classStorage.ts` | Lưu/đọc/xóa draft và kết quả mock trong `sessionStorage` |
| `src/features/classes/types/create-class.types.ts` | Gom input, model mock, validation và flow controller theo use case; không khai báo DTO Backend giả |
| `src/features/classes/types/errors.ts` | Error code/class runtime của Create Class |

## 3. Dữ liệu form mock

```ts
interface CreateClassInput {
  className: string;
  subjectId: string;
  description: string;
}
```

Danh sách môn học hiện là dữ liệu giả lập: Toán, Ngữ văn, Tiếng Anh, Vật lý, Hóa học và Sinh học. Các ID bắt đầu bằng `mock-subject-`, không phải ID production và không được đưa vào contract Backend.

Kết quả thành công nội bộ:

```ts
interface MockCreatedClass extends CreateClassInput {
  classId: string;
  subjectName: string;
  createdAt: string;
  status: 'mock';
}
```

## 4. Validation hiện tại

| Trường | Quy tắc phía FE |
| --- | --- |
| Tên lớp | Unicode NFC; trim và gộp khoảng trắng; bắt buộc; từ 2 đến 255 ký tự; chặn xuống dòng và ký tự điều khiển; cho phép chữ, số và dấu câu thông dụng |
| Môn học | Bắt buộc; `subjectId` phải tồn tại trong danh sách mock; service kiểm tra lại để chặn dữ liệu bị sửa bằng DevTools |
| Mô tả | Không bắt buộc; Unicode NFC; trim; tối đa 1.000 ký tự; cho phép xuống dòng |

React render mô tả dưới dạng text nên thẻ HTML người dùng nhập không được thực thi. Backend sau này vẫn phải lặp lại validation và không được tin dữ liệu từ FE.

## 5. Mock mode và dữ liệu tạm

Biến môi trường:

```env
VITE_CLASS_MODE=mock
```

Hai key `sessionStorage`:

| Key | Nội dung | Khi bị xóa |
| --- | --- | --- |
| `tuteclass.classes.create.draft` | Ba field đang nhập | Submit thành công hoặc người dùng xác nhận Hủy |
| `tuteclass.classes.mock.last-created` | Kết quả mock gần nhất | Tạo lớp khác hoặc rời luồng bằng nút của trang |

Draft được lưu sau 300 ms kể từ lần thay đổi gần nhất. Dữ liệu JSON sai cấu trúc sẽ bị xóa và không làm trang bị lỗi. Không có password, JWT hoặc token trong hai key này.

Panel **Công cụ mock – Development only** chỉ xuất hiện khi Vite ở môi trường development và `VITE_CLASS_MODE=mock`. Panel có ba kịch bản:

- Thành công.
- Tên lớp trùng: báo lỗi trực tiếp ở field tên lớp.
- Lỗi mạng: hiển thị alert, giữ nguyên form để thử lại.

Mock service tuyệt đối không gọi Axios, `apiClient`, `fetch` hoặc `/api/classes`.

## 6. Luồng hoạt động

### Submit thành công

```text
Teacher nhập form
  → FE chuẩn hóa và validate
  → khóa submit
  → mock service chờ khoảng 800 ms
  → xóa draft
  → lưu kết quả mock gần nhất
  → hiển thị success tại cùng route
```

- **Về tổng quan**: xóa kết quả mock và chuyển tới `/teacher/profile`.
- **Tạo lớp khác**: xóa kết quả, reset form và mở lại màn tạo lớp.

### Hủy và quay lại

- Nếu form có dữ liệu, nút **Hủy** mở hộp thoại xác nhận.
- Xác nhận Hủy sẽ xóa draft và về `/teacher/profile`.
- Nút **Quay lại** hoặc browser back không xóa draft để người dùng có thể quay lại tiếp tục.

### API mode

Khi `VITE_CLASS_MODE=api`, trang hiển thị thông báo Backend chưa có contract và khóa nút submit. FE không tự đoán endpoint hoặc payload.

## 7. Trạng thái tích hợp Backend

Hiện chưa có request HTTP cho Create Class. Payload dưới đây chỉ là model UI mock, không phải JSON contract production:

```json
{
  "className": "Toán 9A",
  "subjectId": "mock-subject-math",
  "description": "Ôn thi cuối kỳ"
}
```

Trước khi tích hợp thật, đội Backend cần công bố trong Swagger:

1. Endpoint, method, request DTO và response DTO Create Class.
2. Endpoint lấy danh sách Subject và định dạng ID production.
3. Quy tắc lấy `teacherId` từ JWT; FE không nên gửi hoặc tự chọn `teacherId`.
4. Giới hạn field, mã lỗi duplicate, permission, class limit và lỗi validation.
5. Giá trị mặc định của trạng thái lớp và quyết định về học phí/các field mở rộng.

Khi Swagger có contract, FE sẽ generate lại schema TypeScript, alias request/response ngay trong `create-class.types.ts` và thay adapter mock trong `classesApi.ts`. Nếu DTO khớp nhu cầu FE thì dùng trực tiếp; chỉ giữ mapper khi có chuyển đổi thật sự. Giao diện, validation UX và hook có thể được giữ nếu contract tương thích.

## 8. Kiểm thử FE đã thêm

| Nhóm | Nội dung đã kiểm tra | File |
| --- | --- | --- |
| Validation | Unicode NFC, boundary 2/255, ký tự điều khiển, subject giả, mô tả 1.000/1.001 | `tests/features/classes/createClassValidation.test.ts` |
| Storage | Lưu/khôi phục/xóa draft, JSON hỏng, lưu/xóa success | `tests/features/classes/createClassStorage.test.ts` |
| Mock service | Delay 800 ms, chuẩn hóa, duplicate, network, DevTools, API mode không gửi request | `tests/features/classes/classesApi.test.ts` |
| Trang UI | Ba field, preview, validation, loading, double-submit, retry, success, draft, Hủy và điều hướng | `tests/pages/teacher/CreateClassPage.test.tsx` |
| Phân quyền/CTA | Guest, Student, Teacher và vị trí CTA trong header | `tests/pages/teacher/CreateClassAccess.test.tsx` |
Kiểm tra responsive `375px`, tablet và desktop vẫn cần thực hiện thủ công khi thay đổi CSS vì JSDOM không tính layout CSS thực tế.

## 9. Tiêu chí chuyển sang API thật

- Swagger có đầy đủ endpoint và schema chính thức.
- ID Subject mock được thay bằng dữ liệu từ Backend.
- Service API dùng `apiClient` và JWT Bearer hiện có của dự án.
- Mapping lỗi dựa trên `ProblemDetails` chính thức.
- Test contract xác nhận payload không có field ngoài DTO và Teacher được lấy từ JWT.

Cho đến lúc đó, UI này chỉ là công cụ kiểm thử Frontend và không đại diện cho dữ liệu đã lưu trong hệ thống.

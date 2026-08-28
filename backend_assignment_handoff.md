# Backend Handoff — Hiển thị bài tập đã xuất bản

Ngày đối chiếu: 27/08/2026  
Mục tiêu tạm thời: sau khi Teacher xuất bản đề, Teacher và Student đều nhìn thấy đúng bài tập đã tạo.

## Phạm vi cần Backend xử lý

Chỉ gồm hai đầu việc:

1. Làm API danh sách Assignment cho Teacher.
2. Lưu quan hệ trực tiếp giữa Assignment và buổi học bằng `SessionId`.

Các nội dung AI worker, ESSAY, multiple-answer, cấu hình Publish và mở rộng status API chưa nằm trong handoff này.

## 1. Làm API danh sách Assignment cho Teacher

Hiện tại các file sau vẫn chỉ là skeleton:

- `TuteClass.API/Controllers/AssignmentsController.cs`
- `TuteClass.Application/Services/Assignments/IAssignmentService.cs`
- `TuteClass.Application/Services/Assignments/AssignmentService.cs`

Backend cần mở rộng đúng module hiện tại, không tạo controller hoặc service Assignment song song.

### Endpoint

```http
GET /api/assignments?classId={classId}
Authorization: Bearer <teacher-token>
```

### Quyền truy cập

- Chỉ Teacher được gọi.
- Teacher chỉ được lấy Assignment của lớp mình quản lý.
- Trả `403` nếu lớp thuộc giáo viên khác.
- Trả `400` nếu `classId` không hợp lệ.
- Nếu lớp chưa có bài thì trả `200 []`, không trả dữ liệu mẫu.

### Response FE Teacher cần

```json
[
  {
    "assignmentId": "uuid",
    "classId": "uuid",
    "sessionId": "uuid",
    "lessonId": "uuid-or-null",
    "title": "Đề kiểm tra Toán",
    "assignmentType": "Exam",
    "isExam": true,
    "description": "Đề thi chính thức",
    "deadline": "2026-08-30T03:00:00Z",
    "durationMinutes": 45,
    "allowLateSubmission": false,
    "status": "PUBLISHED",
    "submittedCount": 0,
    "totalStudentCount": 23,
    "needsGradingCount": 0,
    "session": {
      "sessionId": "uuid",
      "startDateTime": "2026-08-30T01:00:00Z",
      "endDateTime": "2026-08-30T03:00:00Z",
      "status": "Scheduled",
      "lesson": null
    }
  }
]
```

Lưu ý:

- `sessionId` phải được trả về để FE nhóm bài theo đúng buổi học.
- `lessonId` và `session.lesson` được phép `null` nếu buổi học chưa tạo Lesson; `session` vẫn phải có để FE tạo nhóm theo buổi.
- FE sẽ map DTO danh sách cuối cùng tại `assignmentMapper` sau khi Backend chốt tên field.
- `submittedCount`, `totalStudentCount` và `needsGradingCount` phải lấy từ dữ liệu thật.
- Nên dùng query không tracking và tránh N+1.
- Status cần thống nhất với FE: `DRAFT`, `PUBLISHED`, `CLOSED`.

## 2. Lưu trực tiếp SessionId trong Assignment

### Vấn đề hiện tại

Teacher chọn một buổi học khi upload đề:

```text
ExamImportJob.SessionId = buổi học đã chọn
```

Nhưng khi Publish, Backend hiện chỉ lưu:

```csharp
LessonId = session.Lesson?.LessonId;
```

Nếu buổi học chưa có Lesson:

```text
LessonId = null
Assignment không có SessionId
```

Khi đó Teacher không thể biết chắc bài vừa tạo thuộc buổi nào. Trang danh sách cũng không thể nhóm bài theo đúng buổi học.

### Thay đổi cần thực hiện

Thêm vào entity `Assignment`:

```csharp
public Guid? SessionId { get; set; }
public ClassSession? Session { get; set; }
```

Sau đó:

1. Tạo migration thêm cột `SessionId` và foreign key tới `ClassSessions`.
2. Thêm index phù hợp, đề xuất `ClassId + SessionId`.
3. Trong `ExamPublishService`, luôn gán:

```csharp
SessionId = job.SessionId;
LessonId = session.Lesson?.LessonId;
```

4. API Teacher Assignment List trả lại `sessionId`.
5. Không bắt buộc `LessonId`; buổi chưa có Lesson vẫn phải hiển thị được bài tập.

## 3. Student phải nhìn thấy bài vừa xuất bản

Backend đã có:

```http
GET /api/student/exams
```

Sau thay đổi trên, cần xác nhận Assignment do Exam Import tạo ra vẫn xuất hiện trong endpoint này khi:

- Assignment có status `Published`.
- Student đang thuộc đúng lớp.
- Assignment có `SessionId` nhưng `LessonId = null`.

Không được yêu cầu Assignment phải có Lesson thì Student mới nhìn thấy.

## 4. Acceptance checklist

- [ ] Publish một đề tạo Assignment có `SessionId` đúng với buổi được chọn.
- [ ] Assignment vẫn được tạo và hiển thị khi buổi học chưa có Lesson.
- [ ] `GET /api/assignments?classId=...` trả bài vừa xuất bản cho đúng Teacher.
- [ ] Teacher khác không đọc được danh sách của lớp này.
- [ ] Student thuộc lớp nhìn thấy bài qua `GET /api/student/exams`.
- [ ] Student ngoài lớp không nhìn thấy bài.
- [ ] Teacher list trả đúng số học viên, số đã nộp và số cần chấm.
- [ ] Không có bài trả `200 []`.
- [ ] Có integration test cho luồng Publish → Teacher List → Student List.

## 5. Thứ tự triển khai đề xuất

1. Thêm `Assignment.SessionId`, relationship, index và migration.
2. Cập nhật `ExamPublishService` để lưu `SessionId`.
3. Bổ sung repository query danh sách Assignment theo Teacher và lớp.
4. Triển khai `IAssignmentService`, `AssignmentService` và `AssignmentsController`.
5. Kiểm tra lại `GET /api/student/exams` với Assignment có `LessonId = null`.
6. Viết integration test xuyên suốt Publish → Teacher List → Student List.

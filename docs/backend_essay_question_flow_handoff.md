# Backend handoff — Luồng câu hỏi tự luận

## Mục tiêu

Cho phép đề nhập từ AI chứa câu `ESSAY` được giáo viên sửa, Verify, Publish; học sinh nhập câu trả lời văn bản và nộp bài ở trạng thái chờ giáo viên chấm.

Không triển khai API chấm tay trong handoff này. Dữ liệu và trạng thái phải được lưu đúng để một phase chấm bài riêng có thể sử dụng sau.

## Lỗi Backend hiện tại

`ExamImportReviewService.UpdateQuestionAsync` đang kiểm tra `Choices.Count < 2` trước khi chuẩn hóa `QuestionType`, sau đó từ chối mọi loại khác `MCQ` bằng `UNSUPPORTED_QUESTION_TYPE`. Do đó payload hợp lệ của câu tự luận luôn nhận `INVALID_CHOICES_COUNT`.

`ExamImportResultLoader.ValidateQuestionsForPublication` cũng chỉ chấp nhận `MCQ`, nên chỉ sửa PATCH vẫn chưa đủ để Verify/Publish ESSAY.

## Contract chỉnh sửa câu hỏi

Endpoint giữ nguyên:

```http
PATCH /api/exam-imports/{jobId}/questions/{questionId}
```

Payload ESSAY:

```json
{
  "questionType": "ESSAY",
  "content": "Trình bày lời giải",
  "score": 3,
  "orderIndex": 2,
  "explanation": null,
  "choices": []
}
```

Yêu cầu xử lý:

- Chuẩn hóa và kiểm tra `questionType` trước validation theo loại câu.
- Chỉ chấp nhận `MCQ` hoặc `ESSAY`.
- `ESSAY`: nội dung không rỗng, điểm trong giới hạn hiện có, `choices` phải rỗng và `explanation` được lưu `null`.
- `MCQ`: giữ validation lựa chọn/đáp án đúng theo contract multiple-answer hiện hành.
- Correction và Review response phải giữ `questionType: "ESSAY"`, `choices: []`, `explanation: null`.
- Không tạo lựa chọn giả cho ESSAY.

Mã lỗi đề xuất:

- `UNSUPPORTED_QUESTION_TYPE`: loại ngoài MCQ/ESSAY.
- `ESSAY_CHOICES_NOT_ALLOWED`: ESSAY có phần tử trong `choices`.
- Các lỗi content, score và order tiếp tục dùng mã hiện có.

## Verify và Publish

- `ValidateQuestionsForPublication` phân nhánh theo `QuestionType`.
- ESSAY hợp lệ khi có nội dung, điểm dương hợp lệ và không có choices.
- `ExamPublishService` lưu `AssignmentQuestion.QuestionType = "ESSAY"` và không tạo `AssignmentQuestionOption`.
- Đề thuần ESSAY và đề hỗn hợp MCQ–ESSAY đều Verify/Publish được.
- Tổng điểm vẫn bao gồm điểm của ESSAY.

## Student Attempt và autosave

Các response câu hỏi hiện có `questionType`; phải trả nguyên giá trị `ESSAY` và `choices: []` cho học sinh.

Endpoint autosave giữ nguyên:

```http
PUT /api/student/attempts/{attemptId}/answers/{questionId}
```

Payload ESSAY:

```json
{
  "selectedOptionId": null,
  "answerText": "Nội dung học sinh nhập"
}
```

Validation theo loại:

- MCQ: dùng `selectedOptionId`, bắt buộc `answerText = null`.
- ESSAY: bắt buộc `selectedOptionId = null`, cho phép `answerText` rỗng để học sinh xóa câu trả lời.
- Chuẩn hóa khoảng trắng theo chính sách hiện tại và trả lại `answerText` trong `savedAnswers` khi reload.
- Giữ kiểm tra ownership, attempt state, deadline và optimistic concurrency hiện có.

## Nộp bài và trạng thái chờ chấm

- Đề thuần MCQ tiếp tục tự chấm và chuyển `Graded` như hiện tại.
- Đề có ít nhất một ESSAY không công bố điểm tạm:
  - Nộp chủ động chuyển attempt từ `InProgress` sang `Submitted`.
  - Hết thời gian cũng tự nộp thành `Submitted`, không chuyển `Expired` theo cách làm mất khả năng chấm tay.
  - Chưa gán tổng `Score` cuối cùng cho đến phase chấm tay.
- `GET result` và response submit phải hỗ trợ `Submitted`; các trường `score`, `totalScore`, `correctCount`, `wrongCount`, `unansweredCount`, `durationSeconds` có thể là `null` khi chưa chấm.
- Không trả đáp án đúng hoặc điểm MCQ tạm trong trạng thái `Submitted`.
- `needsGradingCount` tiếp tục tính attempt `Submitted` để danh sách Teacher báo đúng số bài cần chấm.

## Kiểm thử Backend bắt buộc

- PATCH ESSAY với `choices: []` thành công; có choices bị từ chối đúng mã lỗi.
- Reload Review giữ ESSAY và không sinh lại lựa chọn MCQ.
- Verify/Publish đề thuần ESSAY và đề hỗn hợp.
- Assignment đã publish lưu ESSAY không có options.
- Student tải ESSAY, lưu/cập nhật/xóa `answerText`, reload nhận đúng nội dung.
- Không cho ESSAY lưu `selectedOptionId` và không cho MCQ lưu `answerText`.
- Nộp và hết giờ với đề có ESSAY đều thành `Submitted`, result không lộ điểm.
- Đề thuần MCQ vẫn tự chấm thành `Graded` như trước.
- Teacher list tăng `submittedCount` và `needsGradingCount` đúng cho attempt chờ chấm.

## Lưu ý tích hợp FE

FE không fallback bằng choices giả. Cho tới khi Backend hoàn tất handoff, thao tác lưu/Verify/Publish ESSAY sẽ tiếp tục hiển thị lỗi thật từ API.

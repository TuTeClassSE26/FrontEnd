> **Tài liệu lịch sử:** Chính sách tự nộp sau hai lỗi đã được thay thế ngày 2026-09-13. Dùng [ANTI_CHEAT_REPORTING_INTEGRATION.md](ANTI_CHEAT_REPORTING_INTEGRATION.md) cho implementation hiện tại; không triển khai lại rule Auto Submit trong plan cũ.

# Kế hoạch triển khai Frontend Anti-Cheat Level 1

**Trạng thái: kế hoạch bàn giao để triển khai, chưa phải chức năng FE đã hoàn thành.**

## 1. Mục tiêu và tài liệu đối chiếu

Mở rộng luồng Student làm bài hiện có để autosave đúng thứ tự, báo browser events và phản ánh quyết định Anti-Cheat từ BE. Không thiết kế lại hệ thống attempt.

Tài liệu cần đọc:

- [READMEv1.md](READMEv1.md): quy chuẩn phân tầng, domain, React Query, UI và kiểm tra chất lượng.
- [BE–FE integration contract](../../BackEnd/docs/ANTI_CHEAT_FE_INTEGRATION.md).
- [Backend implementation](../../BackEnd/docs/ANTI_CHEAT_LEVEL_1.md).

Quy chuẩn kiến trúc trong README được áp dụng tại repository FrontEnd hiện tại. Các đường dẫn repository cũ và thông tin “chưa có API thật” trong README là thông tin lịch sử; không dùng chúng để thay thế code/API hiện có.

Backend là nguồn quyết định cuối cùng cho count, trạng thái, reason và grading. FE không tự cộng violationCount, tự đặt AUTO_SUBMITTED hoặc tự chấm bài.

## 2. Phạm vi đã thống nhất

### Có trong đợt này

1. Đồng bộ types, API, mapper với contract Anti-Cheat.
2. Bảo toàn draft trong bộ nhớ khi refetch và sửa câu trả lời.
3. Autosave tuần tự theo câu, flush đúng, dừng khi terminal.
4. Manual submit, timeout và đồng bộ terminal đúng contract.
5. Incident coordinator; report mutation; retry đúng idempotency.
6. Lưu envelope violation chờ retry qua reload, scoped theo user/attempt.
7. Listeners cho visibility, blur, fullscreen và clipboard trong vùng bài thi.
8. Fullscreen trong Start/Resume; warning, trạng thái kết nối, khóa bài và reason ở result.
9. Unit/component tests và kiểm tra trình duyệt thật trên môi trường hiện có.

### Không có trong đợt này

- Không sửa nghiệp vụ BE hoặc thêm endpoint.
- Không tạo ExamSession, route làm bài thứ hai hoặc feature Anti-Cheat độc lập.
- Không thêm heartbeat, polling liên tục, SignalR, webcam, face recognition, watermark, Safe Exam Browser hoặc Teacher Anti-Cheat UI.
- Không làm cơ chế lưu/khôi phục **answer draft local** qua đóng trình duyệt. Answer đã lưu BE vẫn được restore bình thường.
- Không hứa phát hiện mọi screenshot hoặc phần mềm quay màn hình bên ngoài.
- Không nâng framework, thay UI/design system, tạo Axios instance hoặc chuyển cấu trúc toàn repository.
- Không thêm test framework hoặc PostgreSQL/container/port mới.

Nếu phát hiện yêu cầu vượt phạm vi trên, ghi lại riêng, không tự triển khai kèm.

## 3. Hiện trạng và phần đã hoàn thành

### Đã có, phải tái sử dụng

- `api/studentAttempts.api.ts`: Start, GET attempt, autosave, submit, result thật.
- `hooks/student/useAttemptFlow.ts`: timer và điều hướng câu.
- `hooks/student/useAutosaveAnswers.ts`: autosave hiện tại.
- `services/studentAttemptMapper.ts`: DTO -> UI model.
- `StudentAttemptContainer`, `StudentAttemptScreen`, components câu hỏi/timer/submit.
- `useSubmissionResult`, `StudentAttemptResultContainer`, `StudentAttemptResultScreen`.
- `src/services/api/apiClient.ts`: base URL, Bearer token và refresh 401.
- Vitest, Testing Library, Oxlint và build TypeScript/Vite.

### Hai chỉnh sửa cấu trúc đã làm, không làm lại

- Query keys đã chuyển vào `hooks/submissionQueryKeys.ts`.
- `features/submissions/index.ts` đã public export Start; assignments import qua `@/features/submissions`.

Giữ nguyên các key:

```ts
['student-attempts']
['student-attempts', 'detail', attemptId]
['student-attempts', 'result', attemptId]
```

Trước khi sửa, chạy `git status --short` và đọc diff. Có các thay đổi mapper/action/tests của người dùng và phần refactor nói trên trong working tree; không reset hoặc ghi đè chúng.

### Các vấn đề còn phải xử lý

| Hiện trạng | Nguy cơ | Task |
|---|---|---|
| Container set lại toàn bộ attempt khi query đổi | Refetch ghi đè draft, reset đánh dấu/câu hiện tại | FE-02 |
| Autosave chỉ theo dõi pending, chưa có in-flight riêng | Gửi chồng, flush gửi lại, bản cũ có thể ghi sau bản mới | FE-03 |
| Autosave chưa nhận terminal state | Tiếp tục gửi hoặc hiển thị “đã lưu” sai sau submit | FE-03 |
| Mọi lỗi submit 409 đều chuyển result | Chuyển màn hình khi bài vẫn active | FE-04 |
| DTO/model chưa có field Anti-Cheat | Không restore count/reason/session status | FE-01 |
| Global query mặc định không refetch khi focus | Tab quay lại chưa tự biết trạng thái mới | FE-08 |

## 4. Kiến trúc và trách nhiệm file

Tất cả đường dẫn bên dưới nằm trong `src/features/submissions/`, trừ khi ghi rõ.

| File | Loại thay đổi | Trách nhiệm |
|---|---|---|
| `types/antiCheat.types.ts` | Thêm | Violation type, envelope, response, trạng thái vận chuyển |
| `types/studentAttemptApi.types.ts` | Sửa | Contract BE cho start/read/result |
| `types/attempt.types.ts` | Sửa | UI model; giữ status hiện tại, thêm session fields |
| `types/answer.types.ts` | Sửa nếu cần | Payload/draft revision/save state dùng chung trong module |
| `api/studentAttempts.api.ts` | Sửa | Thêm report HTTP, không toast/state/browser listener |
| `hooks/submissionQueryKeys.ts` | Reuse | Query keys, không đổi giá trị |
| `hooks/student/useAttempt.ts` | Thêm | GET query và reconcile trạng thái |
| `hooks/student/useAttemptAnswers.ts` | Thêm | Draft state, revision và acknowledge |
| `hooks/student/useAutosaveAnswers.ts` | Refactor | Scheduler per-question, debounce, flush, stop |
| `hooks/student/useSubmitAttempt.ts` | Thêm | Submit mutation, phân loại lỗi và xác minh state |
| `hooks/student/useAttemptFlow.ts` | Sửa | Timer chỉ chạy theo lifecycle phù hợp |
| `hooks/student/useAttemptAntiCheat.ts` | Thêm | Report mutation, retry, cache reconcile, warning |
| `hooks/student/useAttemptBrowserEvents.ts` | Thêm | Đăng ký/cleanup browser listeners và fullscreen lifecycle |
| `services/attemptIncidentCoordinator.ts` | Thêm | Nhóm event theo hành động; không gọi HTTP |
| `services/attemptViolationStorage.ts` | Thêm | Persistence envelope, validate schema, cleanup theo user |
| `services/studentAttemptMapper.ts` | Sửa | Map DTO thuần, không side effect |
| `components/student/attempt/StudentAttemptContainer.tsx` | Refactor | Ghép hooks và truyền props; không giữ toàn bộ nghiệp vụ |
| `components/student/attempt/StudentAttemptScreen.tsx` | Sửa | Ghép UI, trạng thái disabled và các notice |
| `components/student/attempt/AntiCheatWarningDialog.tsx` | Thêm | Warning lần đầu, callback xác nhận |
| `components/student/attempt/AttemptProtectionNotice.tsx` | Thêm | Fullscreen/reconnect/error; không report trực tiếp |
| `components/student/attempt/AttemptQuestionView.tsx` | Sửa | Truyền quyền chỉnh sửa xuống player |
| `components/student/attempt/AttemptHeader.tsx` | Sửa | Save state/count nếu cần theo thiết kế hiện có |
| `components/student/result/StudentAttemptResultScreen.tsx` | Sửa | Reason và chờ chấm essay |
| `submissions.css` | Sửa | Style scoped, giữ design tokens |

Các chỗ ngoài submissions được phép sửa giới hạn:

- `features/assignments/components/student/list/StudentAssignmentListContainer.tsx`: phối hợp entry Start/fullscreen qua public contract.
- `features/assignments/components/common/AssignmentQuestionPlayer.tsx`: thêm prop disabled/readOnly nếu chưa hỗ trợ, giữ tương thích những nơi đang dùng.
- Public `index.ts` chỉ export phần thực sự cần; tránh export toàn bộ components để không tạo vòng import assignments/submissions.
- Hook/type chỉ có một nơi dùng nhỏ thì không bắt buộc tách file thừa. Không tạo service chỉ bọc API.

Pages giữ vai trò route composition. Không thêm URL endpoint trong hooks/components; mutations từ UI dùng React Query. Không chuyển nghiệp vụ Anti-Cheat vào shared hoặc services toàn app.

## 5. Contract bắt buộc của FE

### 5.1. API report

```http
POST /api/student/attempts/{attemptId}/violations
Authorization: Bearer <token do apiClient quản lý>
Idempotency-Key: <UUID khác 0>
Content-Type: application/json
```

```json
{
  "type": "TAB_SWITCH",
  "incidentId": "cf05f919-95db-4e11-933d-e3154107d576",
  "clientOccurredAt": "2026-09-11T10:20:30+07:00"
}
```

`type` và `incidentId` bắt buộc. `clientOccurredAt` tùy chọn. Không gửi metadata, studentId, count, status hoặc reason.

```ts
type ViolationType =
  | 'TAB_SWITCH' | 'WINDOW_BLUR' | 'FULLSCREEN_EXIT'
  | 'COPY_ATTEMPT' | 'PASTE_ATTEMPT' | 'CUT_ATTEMPT'
  | 'SCREENSHOT_ATTEMPT' | 'SCREEN_RECORD_ATTEMPT'

type SessionStatus = 'ACTIVE' | 'SUBMITTED' | 'AUTO_SUBMITTED'
type SubmitReason = 'STUDENT_SUBMIT' | 'TIME_EXPIRED' | 'ANTI_CHEAT_VIOLATION'

interface ViolationResponse {
  violationCount: number
  limit: number
  action: 'WARNING' | 'SUBMITTED' | 'AUTO_SUBMITTED'
  sessionStatus: SessionStatus
  submitReason: SubmitReason | null
}
```

BE response không có attemptId/incidentId/deduplicated. Hook phải giữ association từ request envelope.

### 5.2. Start/read/result

Thêm `violationCount`, `sessionStatus`, `submitReason`. `durationMinutes` phải chấp nhận null và mapper/UI không tự đổi null thành thời lượng giả.

Start không trả answers. Sau Start/Resume cần GET attempt để lấy `savedAnswers` và questions. Giữ nguyên status grading: không thêm AUTO_SUBMITTED vào AttemptStatus.

### 5.3. Quy tắc terminal

Terminal là server đã xác nhận kết thúc. Không suy ra terminal chỉ vì count local, timeout mạng, HTTP 409 hoặc Student bấm nút Submit.

Phân biệt **tạm khóa UI** khi submitting, hết giờ hiển thị hoặc chờ xác minh với **server terminal**. UI có thể ngăn sửa mà không tự ghi status vào cache thành đã nộp.

## 6. FE-01 — Types, API và mapper

**Phụ thuộc:** không có.

1. Thêm type ở mục 5; không dùng any.
2. Thêm `reportStudentViolation(attemptId, body, idempotencyKey)` qua apiClient.
3. API function chỉ gửi request; không tạo key/timestamp bên trong lần gửi lại.
4. Cập nhật mapper để giữ các session fields, không suy reason từ grading status.
5. Giữ nullable score và duration BE trả về.
6. Kiểm tra public exports không tạo circular runtime import.

**Nghiệm thu:** API test xác nhận URL/header/body; unknown fields không được đưa vào payload; start/read/result map đúng active/terminal/legacy null reason.

## 7. FE-02 — Draft và reconcile khi refetch

**Phụ thuộc:** FE-01.

Mỗi câu cần nhận diện ít nhất:

- Giá trị đang hiển thị.
- `revision` của lần chỉnh sửa hiện tại.
- Revision mới nhất đã được BE xác nhận.
- Dirty/pending/in-flight state do scheduler quản lý.

Revision chỉ phục vụ FE, không gửi thêm vào API BE.

### Quy tắc cập nhật

1. Mở attempt mới: hydrate từ savedAnswers một lần; reset state theo attemptId.
2. Student sửa: cập nhật UI ngay, tăng revision, báo scheduler.
3. Response revision N: acknowledge N; không đánh dấu revision N+1 đã lưu.
4. Refetch ACTIVE: cập nhật session fields; draft dirty vẫn thắng dữ liệu answer từ snapshot cũ.
5. Câu không dirty có thể đồng bộ server, nhưng không áp dụng GET bắt đầu trước một local write vừa được acknowledge để làm lùi answer.
6. Dùng read/write generation hoặc hủy/bỏ snapshot cũ để xử lý trường hợp trên; sau khi save hoàn tất có thể refetch mới để reconcile.
7. Refetch không reset currentQuestionIndex hoặc flaggedQuestionIds khi cùng attempt.
8. Terminal đã xác nhận: khóa sửa và chuyển sang dữ liệu kết quả server; không đẩy draft lên nữa.

Không gọi queueSave hoặc tạo side effect trong callback updater của `setState`; event handler gọi thay đổi draft và scheduler rõ ràng. React có thể gọi updater nhiều lần trong chế độ kiểm tra phát triển.

**Nghiệm thu:** test A -> B khi GET cũ trả A; A -> B -> C với response B chậm; refetch giữ câu hiện tại/flags; đổi attempt không mang draft cũ sang.

## 8. FE-03 — Autosave tuần tự theo câu

**Phụ thuộc:** FE-02.

Trắc nghiệm gửi ngay; tự luận debounce 500 ms. Cả chọn và bỏ chọn phải lưu được. Không thay quy tắc chọn/bỏ chọn hiện có.

### Scheduler

Mỗi câu có tối đa một in-flight request và một bản pending mới nhất.

```text
Sửa A → gửi A
Trong khi A đang chạy: sửa B rồi C → pending = C
A xong → acknowledge A → gửi C
C xong → acknowledge C → đã lưu nếu không còn bản mới
```

- Các câu khác nhau có thể lưu độc lập; không bắt tất cả câu chờ một câu.
- Response thành công cũ không làm mất pending mới.
- Failure giữ draft/pending. Không nuốt lỗi thành trạng thái saved.
- Lỗi mạng không cho biết chắc request đã commit chưa. Retry cùng giá trị hiện tại khi hợp lệ; không hứa tuyệt đối về thứ tự của request đã timeout ở server vì API answer chưa có client revision/idempotency.
- Sau reconnect, đọc lại trạng thái và reconcile trước khi tiếp tục; vấn đề version hóa answer phía BE nếu cần phải tách task, không tự sửa BE trong đợt này.

### Interface chức năng cần có

- `queueSave(questionId, payload, revision)`.
- `flush()`: bỏ debounce, chờ in-flight rồi gửi pending mới nhất cho đến khi sạch hoặc gặp lỗi.
- `stop()`: từ chối queue mới, xóa timer/pending chưa gửi; không tuyên bố request đang chạy đã bị BE hủy.
- Save status và error để UI hiển thị; có thao tác retry rõ ràng.

Tên/interface cụ thể có thể điều chỉnh để khớp hook hiện có, nhưng phải giữ những bảo đảm trên.

**Nghiệm thu:** flush không gửi trùng in-flight; sửa mới không mất; terminal dừng timer; old callback sau đổi attempt không cập nhật state mới; essay và MCQ dùng đúng payload.

## 9. FE-04 — Manual submit và timeout

**Phụ thuộc:** FE-03.

Manual:

```text
Xác nhận → khóa sửa → flush → Submit mutation → reconcile → result
```

- Chặn double-click trong cùng attempt.
- Flush thất bại: không gửi Submit mù quáng; thông báo và cho thử lại nếu chưa terminal/hết giờ.
- Nếu nhận lỗi terminal từ autosave, GET attempt và chuyển theo server state.
- Không coi mọi 409 là completed. Với conflict, đọc code và GET attempt: ACTIVE thì cho xử lý lại; terminal thì chuyển result.
- Mutation thành công cập nhật/invalidate detail/result và danh sách assignment hiện có.

Timeout:

- Tính theo expiresAt, không tính lại từ lúc mount.
- Khi countdown về 0: khóa sửa, xác minh qua GET attempt/luồng BE hiện có.
- Không để flush thất bại ngăn việc xác minh hết giờ mãi mãi.
- Không gửi SubmitReason từ FE.
- BE chưa có serverNow; đồng hồ FE chỉ phục vụ hiển thị. GET có thể trả ACTIVE nếu đồng hồ client chạy nhanh; khi đó xử lý theo BE, không tự gán TIME_EXPIRED.
- Không thêm interval heartbeat hoặc scheduler mới.

**Nghiệm thu:** double-click chỉ có một flow; 409 ACTIVE không mở result; server terminal không mở lại input; timeout gọi một flow xác minh có kiểm soát, không tạo vòng request vô hạn.

## 10. FE-05 — Incident coordinator

**Phụ thuộc:** FE-01; có thể làm cùng lúc FE-02/03 bởi thành viên khác, chưa ghép vào UI.

Coordinator chỉ nhận tín hiệu, trả incidentId; không gửi HTTP, không cộng count.

### Nhóm focus

- WINDOW_BLUR, TAB_SWITCH, FULLSCREEN_EXIT có thể cùng thuộc một chuỗi mất focus.
- Event đầu mở nhóm với một UUID và thời điểm mở cố định.
- Các tín hiệu liên quan trong cùng chuỗi dùng chung UUID; không kéo dài cửa sổ mỗi khi có event.
- Giới hạn nhóm tối đa 2 giây ở FE; BE vẫn quyết định theo thời gian xử lý server.
- Khi đã phục hồi focus/visibility rồi có một chuỗi mất focus mới, tạo incident mới. Không giữ incident của lần Alt + Tab trước cho lần tiếp theo.
- Không chỉ gom theo timestamp toàn cục. Hai hành động độc lập dù gần nhau phải có incident riêng.
- Clipboard luôn là hành động độc lập, không dùng incident của nhóm focus.

Đây là heuristic, không phải chứng minh mọi event có chung nguyên nhân. Phải kiểm tra Alt + Tab, Esc, chuyển tab, quay lại rồi chuyển tiếp trên trình duyệt thật. Nếu thứ tự event không phù hợp, chỉnh coordinator và test, không tùy ý tăng cửa sổ BE.

### Clipboard

- Dùng event copy/paste/cut trên vùng bài thi, không nghe toàn app.
- Ngăn thao tác clipboard trong vùng bị cấm và report attempt theo rule.
- Không vừa report keydown Ctrl+C vừa report copy thành hai hành động.
- Không đọc/lưu clipboard contents.

**Nghiệm thu:** fake clock kiểm tra cửa sổ không trượt; focus events dùng chung ID; clipboard/focus khác ID; hai chuỗi focus độc lập không bị gộp.

## 11. FE-06 — Envelope, mutation, persistence và retry

**Phụ thuộc:** FE-01, FE-05.

Envelope gồm user scope, attemptId, idempotencyKey, body và version schema storage. Tạo key và clientOccurredAt đúng một lần trước lần gửi đầu.

### Gửi và retry

- Gửi event mới sớm. Không chờ gom đủ 2 giây mới gửi.
- Không xếp toàn bộ event vào hàng đợi tuần tự chờ timeout 15 giây: các event cùng incident có thể đến BE ngoài cửa sổ. Cho phép các request event độc lập in-flight; kiểm soát retry theo từng key.
- Retry giữ nguyên body/key, kể cả sau auth refresh.
- Đề xuất retry tự động tối đa 3 lần với backoff 1s, 2s, 4s cho network/5xx. Hết lượt giữ pending và hiển thị thử lại; không loop vô hạn.
- Không retry tự động 400, 403, 404 hoặc 409 IDEMPOTENCY_KEY_REUSED.
- 409 ConcurrentUpdate: reconcile rồi retry có giới hạn cùng envelope nếu phù hợp.
- 401 đi qua apiClient hiện có; không thêm refresh implementation thứ hai.

### Storage

- Dùng sessionStorage cho envelope để tồn tại qua reload trong tab; không hứa khôi phục sau đóng tab/trình duyệt.
- Scope theo user + attempt; identity lấy qua cơ chế auth hiện có, không tự đọc/ghi token ngoài tokenStorage.
- Validate schema/type/UUID khi đọc storage. Không gửi dữ liệu storage tùy ý sang API.
- Lỗi quota/storage unavailable phải chuyển sang trạng thái lỗi/pending trong bộ nhớ và thông báo phù hợp, không giả định đã lưu bền vững.
- Xóa envelope khi nhận response thành công; dọn envelope của user cũ khi logout/đổi user. Không xóa các key storage khác.
- Không lưu answers, token hay raw browser contents.
- Không silently loại bỏ pending do đủ số lượng; nếu queue không xử lý được, tạm khóa thao tác và yêu cầu phục hồi kết nối, không tự gán terminal/count.

### Response cũ

- Receipt R1 WARNING vẫn có thể replay sau R2 AUTO_SUBMITTED.
- Terminal đã biết là trạng thái một chiều đối với cùng attempt.
- Không giảm count đang hiển thị vì response cũ. Giá trị hiển thị chỉ dựa trên những response BE đã nhận, không tự cộng.
- Có terminal response đến giữa một GET đang chạy: hủy/bỏ GET cũ hoặc kiểm soát generation, không cho snapshot ACTIVE cũ mở bài lại.
- Giữ tập incident đã hiện warning để không mở modal lặp. Sau reload dùng count đã hydrate, không dựng lại modal lịch sử chỉ vì replay.
- Khi không chắc thứ tự, GET attempt xác minh mới nhất; không refetch vô hạn sau từng response.

**Nghiệm thu:** mất response rồi retry sau 2 giây không tạo key mới; storage reload giữ timestamp; 409 payload reuse không tự đổi key; WARNING cũ không đảo terminal.

## 12. FE-07 — Listeners và fullscreen lifecycle

**Phụ thuộc:** FE-04, FE-05, FE-06.

### Trạng thái kích hoạt

- Sau khi biết attempt ACTIVE, theo dõi events phù hợp; các trường nhập chỉ được mở khi đã hoàn tất điều kiện vào bài.
- Không giả định đã ACTIVE trước GET/Start response.
- Khi manual submit đang chờ mà BE chưa terminal, không tắt toàn bộ protection để tạo khoảng bypass. Chỉ bỏ qua event do cleanup có kiểm soát sau khi xác nhận terminal.
- Không tự coi initial hidden/không fullscreen là một event vi phạm. Ghi nhận transition thực tế.
- Cleanup listeners, retry timer và fullscreen handlers khi đổi attempt/unmount. Remount/StrictMode không được đăng ký trùng.

### Start và fullscreen

1. Thông báo quy tắc “lần 1 cảnh báo, lần 2 tự nộp” trong luồng Start hiện có.
2. Lệnh requestFullscreen gắn trực tiếp với click, không đợi nhiều API rồi mới gọi.
3. Dùng document root phù hợp để chuyển route không tự làm mất fullscreen.
4. Nếu chưa start và fullscreen thất bại, hiển thị lỗi/khả năng không hỗ trợ, không tạo attempt rồi âm thầm để user làm ngoài điều kiện đã yêu cầu.
5. Nếu attempt đã active khi reload, giữ deadline hiện có và hiển thị nút vào lại fullscreen; không tạo lượt mới và không tự cộng violation do reload.
6. Chỉ report FULLSCREEN_EXIT khi trước đó đã thực sự vào fullscreen trong phiên UI và có transition ra ngoài.
7. Warning không tự buộc fullscreen bằng API không có user gesture; nút xác nhận/tiếp tục có thể yêu cầu vào lại fullscreen.
8. Thiết bị không hỗ trợ: hiển thị rõ chưa thể đáp ứng fullscreen của bài; không tuyên bố protection đầy đủ, không âm thầm downgrade. Chính sách cho phép bypass trên thiết bị đó là quyết định riêng ngoài task.

Fullscreen API cần user activation: [MDN requestFullscreen](https://developer.mozilla.org/en-US/docs/Web/API/Element/requestFullscreen).

### Screenshot và recording

- Khai báo type theo BE, nhưng không tự sinh event nếu không có tín hiệu đáng tin cậy.
- Có thể kiểm tra shortcut mà trình duyệt thực sự chuyển đến trang trên thiết bị được hỗ trợ; bỏ key repeat để tránh đếm nhiều lần cho một lần giữ phím.
- Không biến blur thành SCREENSHOT_ATTEMPT/SCREEN_RECORD_ATTEMPT; blur đã có type riêng.
- Không gọi getDisplayMedia để “phát hiện” phần mềm quay màn hình: đó là API xin quyền thực hiện capture, không phải detector. [MDN getDisplayMedia](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getDisplayMedia)
- Nếu chưa có nguồn tín hiệu phù hợp, ghi rõ type chưa có detector FE trong báo cáo. Không dùng event giả để đạt đủ tám type.

**Nghiệm thu:** clipboard đúng scope; Alt + Tab không bị tính ba hành động do tạo ba incident; cleanup không report; fullscreen rejected/reload/unsupported có UI rõ ràng.

## 13. FE-08 — Ghép UI, result và đồng bộ

**Phụ thuộc:** FE-02 đến FE-07.

### UI states

| Trạng thái | Input | Thông báo/hành động |
|---|---|---|
| Đang tải/xác minh | Khóa | Loading hoặc thử lại |
| ACTIVE, sẵn sàng | Mở | Timer, save indicator |
| WARNING mới | Tạm chặn bởi dialog nếu cần | Count lấy từ BE; xác nhận rồi tiếp tục |
| Lỗi report chưa xác minh | Tạm khóa khi không thể bảo đảm đồng bộ | Thử lại/reconnect; không tuyên bố đã nộp |
| Manual đang submit | Khóa | Đang nộp, chống double-click |
| BE terminal | Khóa vĩnh viễn trong attempt này | Đã nộp/kết quả/chờ chấm |

Tạm khóa do lỗi không đặt SessionStatus thành AUTO_SUBMITTED. Timer không dừng vì modal hay mất mạng.

Khi nhận terminal:

1. Ghi nhận terminal guard theo attempt ngay để callbacks không nhận answer mới.
2. Dừng timer autosave/queue mới, đóng submit/warning dialogs.
3. Cleanup protection; tránh sinh FULLSCREEN_EXIT từ cleanup.
4. Invalidate/update detail, result và assignment list.
5. Điều hướng bằng route hiện có, replace khi phù hợp; không gọi Submit API thêm.

### Result

- Hiển thị STUDENT_SUBMIT, TIME_EXPIRED, ANTI_CHEAT_VIOLATION bằng tiếng Việt.
- Legacy null reason: dùng mô tả chung, không suy đoán.
- Essay Submitted + score null: chờ giáo viên chấm.
- Không thay đổi chính sách hiện có về quyền xem điểm.
- `Expired` có thể có điểm đã chấm ở BE; đối chiếu màn hình hiện tại đang chỉ coi Graded/Completed là đã chấm, tránh hiển thị sai “chờ chấm” cho bài hết giờ có kết quả.

### Reconnect/focus

- Dùng query refetch của feature khi focus/reconnect, không đổi cấu hình toàn app.
- Reconcile phải qua bảo vệ draft/terminal ở FE-02/06.
- BE chưa push trạng thái sang tab khác; GET và lỗi autosave giúp tab đó nhận biết terminal.
- Không thêm cơ chế khóa đa tab hoặc BroadcastChannel trong đợt này. Không hứa giữ nguyên mọi draft giữa hai tab cùng chỉnh sửa.

**Nghiệm thu:** warning một lần/incident; terminal không mở lại; UI giữ style hiện có, keyboard focus/loading/error/disabled rõ ràng; essay và timeout result đúng.

## 14. Bảng lỗi cần triển khai

| HTTP/code | Hành động |
|---|---|
| 400 INVALID_VIOLATION_ID / TYPE hoặc binding error | Không retry nguyên lỗi; báo lỗi kỹ thuật phù hợp, giữ khả năng đồng bộ |
| 400 INVALID_EXAM | Đọc lại trạng thái, không tiếp tục report vô hạn |
| 400 ATTEMPT_SUBMITTED / ATTEMPT_EXPIRED khi autosave | Ngừng ghi, xác minh terminal |
| 401 | Dùng auth flow hiện có, giữ envelope nếu retry |
| 403 | Dừng thao tác không hợp lệ; không đổi identity trong payload |
| 404 | Thông báo attempt không còn hợp lệ, về danh sách |
| 409 IDEMPOTENCY_KEY_REUSED | Không tạo key mới để né; kiểm tra envelope |
| 409 submit conflict / ConcurrentUpdate | GET xác minh; không tự coi đã nộp |
| 409 ATTEMPT_ALREADY_COMPLETED khi Start | Refetch danh sách/attempt, mở kết quả nếu xác định được ID |
| Network/5xx | Không biết chắc commit; retry report đúng key, không tự reset count |

Application error thường có status/title/code/errors/traceId. Model binding và authorization có thể không có code; phân loại HTTP trước và đọc code nếu có. Không đưa token/answers vào log hoặc thông báo lỗi.

## 15. FE-09 — Test tự động

Đặt tests trong `FrontEnd/tests`, theo convention hiện có. Tên gợi ý:

- `student-anticheat.api.test.ts`: request/header/types/refresh replay.
- `attempt-incident-coordinator.test.ts`: fake clock, chuỗi event.
- `attempt-violation-storage.test.ts`: reload/user scope/schema/quota.
- `use-attempt-anticheat.test.tsx`: mutation/retry/terminal ordering.
- `use-attempt-answers.test.tsx`: draft/revision/refetch ordering.
- `use-autosave-answers.test.tsx`: deferred promises, per-question scheduling/flush/stop.
- `student-attempt-anticheat.test.tsx`: UI integration.

Không viết test chỉ so sánh cấu trúc code. Dùng promise chủ động resolve/reject theo thứ tự và fake timers để kiểm tra hành vi.

| ID | Kịch bản | Expected |
|---|---|---|
| T01 | Lưu A, sửa B/C khi A in-flight | Chỉ một in-flight/câu; gửi C sau A |
| T02 | flush khi A đang chạy | Không gửi A lần hai; chờ pending mới nhất |
| T03 | Refetch cũ trả sau chỉnh sửa/ack | Không quay về answer cũ |
| T04 | Terminal trong lúc debounce/in-flight | Không gửi timer mới; callback cũ không mở bài |
| T05 | Ba focus events cùng chuỗi | Cùng incident, key riêng |
| T06 | Copy rồi tab switch ngay | Incident khác |
| T07 | Duplicate sát cuối cửa sổ | Không kéo dài cửa sổ |
| T08 | Retry sau 2 giây | Nguyên key/body/timestamp |
| T09 | R2 terminal rồi R1 WARNING | UI vẫn terminal |
| T10 | GET ACTIVE cũ về sau terminal | Không mở lại input |
| T11 | 409 submit nhưng GET ACTIVE | Không chuyển result |
| T12 | 409 key/body conflict | Không đổi key tự động |
| T13 | Refresh 401 rồi replay | Key/body giữ nguyên |
| T14 | Reload pending envelope | Giữ scope và request identity |
| T15 | Đổi user/attempt | Không replay request của user/attempt cũ |
| T16 | StrictMode/remount | Không listener/timer/request trùng |
| T17 | Cleanup fullscreen sau submit | Không tạo violation mới |
| T18 | Essay Auto Submit | Chờ chấm, không hiện điểm 0 |
| T19 | Timeout có điểm BE | Không gắn nhãn chờ chấm sai |
| T20 | Autosave fail khi timer hết | Vẫn khóa và xác minh deadline |
| T21 | Storage hỏng/unavailable | Không crash hoặc silently coi đã lưu |
| T22 | Refresh trạng thái cùng attempt | Giữ flags/câu hiện tại/draft |

## 16. Kiểm thử trình duyệt và môi trường

Tái sử dụng cấu hình VITE_API_BASE_URL và môi trường BE hiện có; không đổi port để phục vụ task. PostgreSQL hiện dùng 5434. Đảm bảo database API đã có migration Anti-Cheat; database test có migration không có nghĩa database API cũng đã cập nhật.

Chuẩn bị Student thuộc lớp và nhiều bài Published còn hạn/chưa làm để kiểm thử từng case. Không reset count trong DB để tạo lại lượt đã nộp.

Các ca kiểm tra thật:

1. Start -> lưu answer -> refetch/reload -> answer/count/deadline đúng.
2. Alt + Tab: xem Network xác nhận incident chung, key riêng, count chỉ tăng một lần khi trong cửa sổ BE.
3. Copy rồi chuyển tab: hai hành động riêng, BE auto-submit ở lần hai.
4. Esc/thoát fullscreen -> warning; tiếp tục fullscreen không sinh violation giả.
5. Manual submit cùng report -> reason theo BE, result không lỗi do race UI.
6. Auto-submit khi có autosave -> UI phản ánh answers BE thực sự nhận, không báo pending đã lưu.
7. Offline/reconnect/reload -> giữ key; trạng thái chưa xác minh rõ ràng.
8. Mở tab khác cùng attempt -> sau khi đồng bộ, không sửa bài terminal.
9. Essay auto-submit và bài hết giờ -> result đúng trạng thái.
10. Trình duyệt/thiết bị không hỗ trợ fullscreen -> thông báo rõ, không hứa protection đầy đủ.

Ghi tên/version trình duyệt, hệ điều hành, bước thực hiện và response thực tế. Test DOM mô phỏng không thay thế test browser events thật.

Chạy từ FrontEnd:

```powershell
npm run test
npm run lint
npm run build
```

Nếu PowerShell chặn npm.ps1, dùng `npm.cmd` tương ứng, không thay execution policy toàn máy. Dùng dependencies/lockfile hiện có, không nâng version để né lỗi task. Nếu có lỗi nền, ghi riêng và chứng minh phạm vi; không tuyên bố pass khi test chưa chạy.

## 17. Chia việc cho thành viên

| Nhóm công việc | Task | Điều kiện bắt đầu | Bàn giao |
|---|---|---|---|
| Contract | FE-01 | Đọc BE contract | Types/API/mapper và tests |
| Draft và autosave | FE-02, FE-03 | FE-01 | Hook interfaces + ordering tests |
| Submit | FE-04 | FE-03 | Manual/timeout reconcile |
| Event transport | FE-05, FE-06 | FE-01 | Coordinator/envelope/retry tests |
| Browser và UI | FE-07, FE-08 | Các interfaces đã thống nhất | Listener/UI integration |
| Kiểm thử tích hợp | FE-09, mục 16 | Các task đã ghép | Test results và giới hạn |

Nhóm autosave và event transport có thể làm độc lập sau FE-01. Chỉ một người chịu trách nhiệm ghép StudentAttemptContainer, tránh nhiều thành viên sửa cùng file đồng thời. Trước khi code thống nhất interface hook và terminal callback, không để mỗi hook tự có một nguồn status/count riêng.

Thứ tự merge đề xuất: FE-01 -> FE-02/03 -> FE-04 -> FE-05/06 -> FE-07/08 -> kiểm thử tích hợp. Mỗi task nhỏ phải typecheck được; không tạo implementation giả trả mock khi API lỗi.

## 18. Definition of Done và báo cáo

Chỉ coi task FE hoàn thành khi:

- Luồng làm bài thật dùng BE contract, không fallback mock.
- Autosave/draft/refetch không gây các lỗi ordering đã liệt kê trong điều kiện test.
- Count/status/reason quyết định bởi BE; không tự submit lần hai khi nhận Auto Submit.
- Incident/idempotency/terminal replay đúng các ca test.
- Fullscreen/clipboard/focus được kiểm tra thật và ghi rõ phạm vi hỗ trợ.
- Reload/reconnect, error/loading/disabled, essay/result hoạt động đúng.
- Test/lint/build đạt yêu cầu hoặc có báo cáo blocker cụ thể, không che giấu.
- Giữ nguyên các thay đổi có sẵn của người dùng; không sửa BE và không mở rộng scope.

Báo cáo cuối cần ghi: files changed; task hoàn thành; contract; autosave ordering; incident/retry; terminal handling; fullscreen/browser support; test commands và kết quả; manual verification; giới hạn còn lại.

**Giới hạn phải nêu rõ:** answer chưa autosave có thể mất khi đóng trang; sessionStorage không bảo đảm tồn tại sau đóng tab; sự kiện browser có thể không đến BE khi trang bị đóng; không có detector toàn diện cho OS screenshot/recording; API answer chưa có client revision nên không tuyên bố giải quyết mọi race sau network timeout hoặc giữa nhiều tab; không có heartbeat/push mới.

# Git Workflow Convention — TuteClass Frontend

Quy ước làm việc Git chung cho team Frontend. Tài liệu kế thừa format Student ID của Backend và bổ sung các kiểm tra đặc thù React, TypeScript, OpenAPI và Docker.

## 1. Nhánh chuẩn

- `develop`: nhánh tích hợp chính của team FE; mọi Pull Request thông thường phải target vào đây.
- Không push trực tiếp lên `develop`.
- Mỗi branch chỉ xử lý một task hoặc một nhóm thay đổi có cùng mục tiêu.
- Không đưa refactor không liên quan vào branch sửa bug hoặc feature.

## 2. Branch naming

```text
<type>/<StudentID>-<short-task-name>
```

| Type | Khi sử dụng | Ví dụ |
|---|---|---|
| `feature` | Thêm chức năng hoặc UI mới | `feature/DE190759-profile-avatar` |
| `bugfix` | Sửa lỗi trên `develop` | `bugfix/DE190759-google-origin-error` |
| `refactor` | Đổi cấu trúc, không đổi hành vi | `refactor/DE190759-auth-services` |
| `docs` | Chỉ cập nhật tài liệu | `docs/DE190759-git-workflow` |
| `test` | Chỉ thêm hoặc sửa test | `test/DE190759-profile-contract` |
| `chore` | Tooling, dependency, CI hoặc cấu hình | `chore/DE190759-update-vite` |

Quy tắc:

- Dùng Student ID viết hoa, ví dụ `DE190759`; không dùng tên cá nhân.
- Phần mô tả dùng chữ thường, tiếng Anh ngắn gọn và phân tách bằng dấu `-`.
- Không dùng khoảng trắng, dấu tiếng Việt, ký tự đặc biệt hoặc tên file dài trong branch.
- Không tái sử dụng branch đã merge cho task mới.

## 3. Commit message

```text
[StudentID] type(scope): short description
```

`scope` được khuyến nghị cho source code và có thể bỏ qua với thay đổi rất nhỏ.

| Type | Khi sử dụng |
|---|---|
| `feat` | Thêm hành vi mới cho người dùng |
| `fix` | Sửa lỗi |
| `refactor` | Đổi cấu trúc nhưng không đổi behavior/contract |
| `test` | Thêm hoặc sửa test |
| `docs` | Chỉ cập nhật tài liệu |
| `chore` | Tooling, dependency, config hoặc cleanup |
| `style` | Chỉ định dạng/CSS, không đổi logic |
| `perf` | Cải thiện hiệu năng |
| `ci` | GitHub Actions hoặc pipeline |

Scope thường dùng:

```text
auth, profile, classes, notifications, health, api, ui, router, docs, ci
```

Ví dụ:

```text
[DE190759] feat(auth): add Google login button
[DE190759] fix(profile): validate avatar response
[DE190759] refactor(api): split endpoint registry by domain
[DE190759] test(classes): cover duplicate class name
[DE190759] docs: update frontend data flow
```

Quy tắc commit:

- Mô tả dùng động từ hiện tại, ngắn gọn và nói rõ kết quả thay đổi.
- Một commit nên có một mục đích có thể review hoặc revert độc lập.
- Không dùng message mơ hồ như `update`, `fix code`, `done`, `final` hoặc `refactor architecture` mà không có scope/mô tả.
- Không commit `.env`, secret, token, build output, log hoặc dữ liệu cá nhân.
- Không sửa thủ công generated OpenAPI files.

## 4. Quy trình bắt đầu task

```powershell
git switch develop
git pull --ff-only origin develop
git switch -c feature/DE190759-short-task-name
```

Thay `feature` bằng đúng loại branch. Trước khi sửa code:

1. Đọc task và xác định phạm vi.
2. Kiểm tra `git status` để không ghi đè thay đổi chưa commit của người khác.
3. Đọc [cấu trúc Frontend](./frontend-structure/frontend-project-structure.md).
4. Với API task, đọc [ma trận FE ↔ BE](./frontend-structure/api-data-flow.md) và Swagger/OpenAPI hiện hành.

## 5. Đồng bộ với `develop`

Trước khi mở hoặc cập nhật Pull Request:

```powershell
git fetch origin
git merge origin/develop
```

- Giải quyết conflict trên feature branch, sau đó chạy lại verification.
- Không force-push branch đang được nhiều người cùng sử dụng.
- Chỉ rebase khi branch chưa được chia sẻ hoặc team đã thống nhất trước.
- Không dùng `git reset --hard` hoặc xóa thay đổi chưa xác định chủ sở hữu.

## 6. Verification trước commit/PR

### Thay đổi source thông thường

```powershell
npm run typecheck
npm run test:typecheck
npm test
npm run lint
npm run check:api
npm run build
```

### Thay đổi Docker, Nginx hoặc build configuration

Chạy toàn bộ nhóm trên và:

```powershell
docker build .
```

### Thay đổi chỉ có tài liệu

```powershell
git diff --check
```

Kiểm tra thêm mọi Markdown link vừa tạo. Không ghi `PASS` trong report nếu lệnh chưa chạy hoặc đang fail.

### Thay đổi OpenAPI contract

Khi Backend contract thay đổi:

```powershell
npm run generate:api
npm run check:api
```

Commit cùng nhau:

- `openapi/openapi.json`.
- Các file `src/shared/api/generated/*.schema.d.ts` thay đổi.
- DTO alias theo use case và contract tests liên quan.
- Tài liệu endpoint/data flow bị ảnh hưởng.

Không chỉnh tay snapshot hoặc generated schema để làm `check:api` pass.

## 7. Push và Pull Request

```powershell
git push -u origin feature/DE190759-short-task-name
```

Pull Request phải target `develop` và có title:

```text
[StudentID] type(scope): short description
```

PR description tối thiểu:

```markdown
## Summary
- Thay đổi gì và vì sao

## API / Data Flow
- Endpoint, payload, DTO hoặc ghi "Không thay đổi"

## UI Evidence
- Screenshot/video trước–sau hoặc ghi "Không có thay đổi UI"

## Verification
- [ ] npm run typecheck
- [ ] npm run test:typecheck
- [ ] npm test
- [ ] npm run lint
- [ ] npm run check:api
- [ ] npm run build
- [ ] docker build . — nếu liên quan

## Limitations
- Mock/provisional dependency, E2E chưa chạy hoặc warning còn lại
```

Không đánh dấu checkbox nếu lệnh chưa chạy thành công.

## 8. Điều kiện merge

PR chỉ được merge khi:

- Phạm vi đúng task và không chứa file ngoài ý muốn.
- CI trên `.github/workflows/ci.yml` đã PASS.
- Không còn review comment cần xử lý.
- Có ít nhất một reviewer FE chấp thuận.
- Không có secret, `.env`, token, dữ liệu cá nhân hoặc console log nhạy cảm.
- UI thay đổi có screenshot/video.
- API thay đổi có endpoint, DTO, error handling và contract test tương ứng.
- Tài liệu trong `docs` được cập nhật sau khi source và verification hoàn tất.

Ưu tiên Squash and merge để một PR tương ứng một commit rõ ràng trên `develop`, trừ khi team cần giữ lịch sử commit chi tiết.

## 9. Checklist review kiến trúc FE

- Page gọi aggregate hook và truyền controller xuống component; không gọi Axios/service/storage/DTO trực tiếp.
- Component chỉ nhận props/phát callback, không import hook/service; hook không gọi Axios trực tiếp.
- Endpoint nằm trong `src/shared/constants/endpoints/`.
- DTO Backend lấy từ generated OpenAPI và alias theo use case.
- Ngoài Auth, type dùng chung nằm trong file phẳng `types/<use-case>.types.ts`; không nested folder hoặc barrel.
- Auth được phép giữ `dto/models/controllers/sdk` do token, session, Google Identity và mapping bảo mật.
- DTO giống nhu cầu FE được dùng trực tiếp; không tạo mapper chỉ để copy field.
- Utility riêng không được import chéo feature; helper dùng chung nằm trong `src/utils/`.
- Service chỉ giữ runtime guard/model khi contract cần chuyển đổi hoặc OpenAPI chưa biểu diễn đúng `required/nullable`.
- Không tạo scaffold hoặc `.gitkeep` không cần thiết.
- Auth/API log không làm lộ password, OTP, token, authorization, email đầy đủ hoặc PII.
- Classes phải lấy DTO từ generated OpenAPI và giữ runtime guard khi Swagger chưa mô tả đúng required/nullable; Notifications không tự nhận model mock là Backend contract.

## 10. Trường hợp khẩn cấp

Nếu phát hiện secret hoặc token đã được commit:

1. Báo ngay cho team lead.
2. Thu hồi/rotate secret ở hệ thống cung cấp.
3. Không chỉ xóa secret ở commit mới rồi coi là hoàn tất; secret vẫn tồn tại trong lịch sử Git.
4. Thống nhất với team trước khi rewrite history hoặc force-push.

Nếu CI fail, sửa nguyên nhân trên chính feature branch và push lại; không merge bằng cách bỏ qua verification.

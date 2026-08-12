# Cấu trúc Frontend TuteClass

Markdown này là nguồn kiến trúc chuẩn của dự án. Hai file `.docx` trong `docs` chỉ là tài liệu lịch sử. Bản tra cứu nhanh folder nằm tại [STRUCTURE.md](../STRUCTURE.md).

## 1. Luồng chuẩn

```text
User → AppRoutes → Route Page → Aggregate Hook → Feature Component
                                      └────────→ Feature Service
                                                     ↓
                                      Endpoint registry + API Client
                                                     ↓
                                                  Backend

Backend JSON → Generated DTO → optional guard/mapper → DTO hoặc domain model → Hook controller → Component
```

Page là điểm ghép Hook và Component: Page gọi hook, nhận controller rồi truyền xuống component. Component không gọi ngược vào hook/service. Trang tĩnh được phép bỏ qua tầng không cần thiết.

## 2. Trách nhiệm

| Tầng | Trách nhiệm | Không được làm |
|---|---|---|
| `routes/` | Route tree và guard session/role | Chứa endpoint hoặc business flow |
| `contexts/` | Auth, Theme và provider toàn ứng dụng | Trở thành kho business logic của feature |
| `layouts/` | Shell Public/Student/Teacher/Admin | Gọi feature service trực tiếp |
| `pages/` | Gọi aggregate hook, truyền controller xuống feature screen | Gọi Axios/service/storage/DTO trực tiếp |
| `features/*/components` | Render UI, UI-only state và callback props | Import feature hook/service hoặc generated DTO |
| `features/*/hooks` | State, React Query, mutation, validation flow, navigation và log | Gọi Axios trực tiếp hoặc render JSX nghiệp vụ |
| `features/*/services` | Payload, endpoint call, DTO validation, mapper/error | Chứa React state/render |
| `features/*/types` | Controller, DTO alias, model và error | Viết lại response đã có trong OpenAPI |
| `services/` | Axios transport, token storage và logger | Import feature hoặc chứa nghiệp vụ riêng |
| `utils/` | Pure helper dùng bởi nhiều feature | Helper chỉ thuộc một feature |
| `shared/` | Generated schemas, endpoint và route constants | Chứa component/side effect nghiệp vụ |

`AuthContext` là ngoại lệ composition được phép gọi session service để bootstrap/refresh/logout toàn ứng dụng. Ngoại lệ này không áp dụng cho page hoặc component.

## 3. Cấu trúc thực tế

```text
src/
├── App.tsx
├── main.tsx
├── index.css
├── components/common/
├── contexts/
├── layouts/
├── routes/
├── pages/{public,student,teacher,admin,shared}/
├── features/
│   └── <feature>/
│       ├── components/
│       ├── hooks/
│       ├── services/
│       ├── types/
│       │   ├── <use-case>.types.ts
│       │   └── errors.ts
│       └── utils/
├── services/{apiClient,authTokenStorage,logger}.ts
├── utils/passwordValidation.ts
├── shared/
│   ├── api/generated/
│   └── constants/
└── styles/
```

Feature hiện có: Auth, Profile, Health, Classes, Notifications, Landing, Learning Progress, Teaching và Tuition. Chỉ tạo folder thực sự cần; repository không giữ `.gitkeep` để dựng scaffold.

Type được dùng qua nhiều module trong cùng feature phải nằm trong file phẳng `types/<use-case>.types.ts`; type chỉ dùng trong một file tiếp tục colocate. File use case chứa DTO alias và type FE thực sự cần, còn module source/test import trực tiếp file đó. Feature ngoài Auth không dùng nested type folder hoặc `types/index.ts`.

Auth là ngoại lệ duy nhất, tiếp tục chia `dto/models/controllers/sdk` vì token, session, Google Identity và mapping bảo mật. Utility riêng nằm trong `<feature>/utils`; utility dùng bởi ít nhất hai feature nằm trong `src/utils`. Feature không được import private utility của feature khác.

## 4. DTO và OpenAPI

- `openapi/openapi.json` là snapshot đầy đủ của Backend contract, không sửa thủ công.
- `src/shared/api/generated/{auth,users,health,classes}.schema.d.ts` được sinh theo domain Backend.
- Ngoài Auth, source alias generated DTO trong file như `profile.types.ts`, `sessions.types.ts` hoặc `health.types.ts`; Auth giữ `*.dto.ts` riêng.
- DTO giống hoàn toàn nhu cầu FE được dùng trực tiếp; chỉ giữ model/mapper khi có chuyển đổi, dữ liệu nhạy cảm hoặc runtime guard cần thiết.
- Nếu OpenAPI mô tả sai `required/nullable`, sửa contract phía BE; không sửa generated schema thủ công hoặc làm yếu boundary guard.
- Classes dùng contract OpenAPI và Backend thật; runtime guard bù cho các field `required/nullable` chưa được Swagger biểu diễn chính xác. Notifications chưa có OpenAPI tag nên chỉ dùng model nội bộ và adapter provisional.
- Không khai báo response interface viết tay trùng Backend contract.

## 5. Endpoint và transport

Endpoint chỉ nằm trong `src/shared/constants/endpoints/`. Endpoint có identifier phải dùng builder function và encode giá trị động.

`src/services/apiClient.ts` chỉ quản lý base URL, Bearer header, refresh rotation, retry một lần và lifecycle log. Business endpoint thuộc feature service, không thuộc root service.

## 6. Logging

- Dùng `createLogger(scope)` và `createOperationId(prefix)`; không dùng `console.log` cho flow nghiệp vụ.
- Logger chỉ bật trong development, no-op ở test/production.
- API chỉ log method, path không query, status và duration; không log body/header.
- Hook log submit, validation field names, success/failure và navigation.
- Password, OTP, authorization, access/refresh token, Google ID token và verification token bị redacted; email được mask, full name/PII không cần thiết bị loại bỏ.

## 7. Bảo vệ kiến trúc và UI

- Compatibility path của cấu trúc cũ đã bị xóa; source import trực tiếp module theo use case.
- Architecture test chặn page vượt tầng, component import hook/service, root service import feature, exported contract ngoài `types/`, utility import chéo feature, DTO viết tay, endpoint literal và scaffold rỗng.
- Component/page tests giữ coverage cho handler và navigation hiện có; action placeholder chưa có handler tiếp tục giữ nguyên, không tự đoán route hoặc thay đổi UX.

## 8. Verification bắt buộc

```powershell
npm run typecheck
npm run test:typecheck
npm test
npm run lint
npm run check:api
npm run build
docker build .
```

Chỉ ghi `PASS` khi lệnh thực sự chạy thành công. Ma trận route, hook, service, endpoint và DTO nằm tại [API data flow](./api-data-flow.md).

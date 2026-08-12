# Frontend Project Structure

TuteClass Frontend sử dụng Feature-Based Architecture. Code được đặt theo nơi sở hữu nghiệp vụ và phạm vi tái sử dụng, không tạo folder chỉ để làm đầy cấu trúc.

## 1. Luồng chuẩn

```text
Route → Page → Aggregate Hook → Feature Component
                         └────→ Feature Service → API Client → Backend

Backend JSON → Generated DTO → optional guard/mapper → DTO hoặc domain model → Hook controller → Component
```

- Page gọi aggregate hook và truyền controller xuống component.
- Component render UI và phát callback; không gọi hook, service hoặc API trực tiếp.
- Hook giữ state, React Query, validation flow, navigation và operation log.
- Service gọi endpoint; dùng DTO trực tiếp khi contract khớp, chỉ guard/map khi có nhu cầu thực tế.
- Trang tĩnh được phép bỏ qua hook/service nếu không có trách nhiệm tương ứng.

## 2. Cấu trúc `src`

```text
src/
├── App.tsx
├── main.tsx
├── index.css
├── assets/                         # Ảnh, icon và tài nguyên tĩnh
├── components/common/              # UI dùng chung nhiều feature
├── contexts/                       # Auth, Theme và App providers
├── layouts/                        # Public, Student, Teacher, Admin shells
├── routes/                         # AppRoutes và RouteGuards
├── pages/
│   ├── public/
│   ├── student/
│   ├── teacher/
│   ├── admin/
│   └── shared/
├── features/
│   └── <feature>/
│       ├── components/
│       ├── hooks/
│       ├── services/
│       ├── types/
│       │   ├── <use-case>.types.ts  # DTO alias + type FE của một chức năng
│       │   └── errors.ts            # Chỉ tạo khi có error class dùng runtime
│       └── utils/
├── services/                       # apiClient, token storage, logger
├── shared/
│   ├── api/generated/              # Generated OpenAPI theo domain
│   └── constants/                  # Route và endpoint registry
├── styles/                         # Global tokens/theme/shell CSS
└── utils/                          # Pure helper dùng bởi nhiều feature
```

Folder trong `<feature>` là tùy nhu cầu. Feature UI đơn giản không bắt buộc có đủ `hooks`, `services`, `types` hoặc `utils`.

## 3. Trách nhiệm từng khu vực

| Khu vực | Trách nhiệm | Không đặt tại đây |
|---|---|---|
| `pages/` | Route entry, gọi aggregate hook, truyền controller | Axios, service, storage, DTO hoặc mapper |
| `features/*/components` | UI và callback props | Hook/service/API call của feature |
| `features/*/hooks` | State, query/mutation, validation flow, navigation | JSX nghiệp vụ hoặc Axios trực tiếp |
| `features/*/services` | API/provisional adapter, payload, DTO validation, mapper | React state/render |
| `features/*/types` | Contract dùng chung trong feature | Helper/validation có code xử lý |
| `features/*/utils` | Helper/validation riêng của một feature | Helper được nhiều feature sử dụng |
| `services/` | Transport, token storage và logging toàn ứng dụng | Business logic của một feature |
| `utils/` | Pure helper dùng từ hai feature trở lên | Logic chỉ thuộc một feature |
| `components/common` | UI thật sự dùng lại | Component chỉ phục vụ một feature |

## 4. Quy tắc `types/`

Mặc định, mỗi chức năng có một file phẳng `types/<use-case>.types.ts`. File này có thể chứa:

- Request/response DTO alias trực tiếp từ generated OpenAPI.
- Form input, domain model hoặc result chỉ khi FE thực sự cần type khác DTO.
- Controller state/action giữa Hook và Component của cùng use case.
- Type SDK bên thứ ba nếu chỉ thuộc use case đó.

Module phải import trực tiếp file sở hữu type. Feature ngoài Auth không tạo nested `dto/`, `models/`, `controllers/`, `sdk/` hoặc `types/index.ts`. `errors.ts` được giữ riêng khi có error class dùng runtime.

Auth là ngoại lệ có chủ đích: feature này tiếp tục dùng `dto/`, `models/`, `controllers/`, `sdk/`, `errors.ts` và public `index.ts` vì có token, session, Google Identity và nhiều mapping bảo mật. Ngoại lệ Auth không được sao chép sang feature khác.

Type chỉ dùng trong một file, ví dụ component props hoặc hook-private options, được đặt cạnh implementation trong chính file đó. Không chuyển mọi interface vào `types/` một cách máy móc.

Không được:

- Tạo `features/<feature>/types.ts` dạng catch-all.
- Tạo nested type folder hoặc barrel trong feature ngoài Auth.
- Viết lại Backend response interface đã có trong OpenAPI.
- Đặt validation/helper runtime trong `types/`.
- Export contract dùng chung từ component, hook, service hoặc utility.
- Tạo mapper chỉ để copy các field giống hệt nhau.

## 5. Quy tắc `utils/` và validation

- Helper/validation chỉ thuộc Auth nằm trong `features/auth/utils/`.
- Helper/validation chỉ thuộc Classes nằm trong `features/classes/utils/`.
- Password policy được Auth và Profile dùng chung nên nằm tại `src/utils/passwordValidation.ts`.
- Utility riêng của một feature không được import trực tiếp từ feature khác; nếu thật sự dùng chung, chuyển nó lên `src/utils`.
- Storage chỉ phục vụ một feature nằm trong `features/<feature>/utils`, không đặt trong API service.

## 6. DTO và endpoint

- `openapi/openapi.json` là snapshot contract Backend, không sửa thủ công.
- Generated declarations nằm trong `src/shared/api/generated/` theo domain Auth, Users, Health và Classes.
- BE sở hữu request/response DTO; FE alias trực tiếp generated type trong `<use-case>.types.ts`.
- Khi DTO đúng hoàn toàn nhu cầu FE, service dùng trực tiếp và không tạo model/mapper trùng lặp.
- Chỉ giữ model/mapper khi đổi tên/cấu trúc, chuẩn hóa, tách dữ liệu nhạy cảm hoặc kiểm tra runtime thật sự cần thiết.
- Nếu OpenAPI sinh sai `required/nullable`, báo và sửa contract phía BE; trong thời gian chờ vẫn giữ boundary guard, không sửa generated schema thủ công.
- Endpoint chỉ khai báo trong `src/shared/constants/endpoints/`; endpoint động dùng builder function.
- Feature chưa có OpenAPI contract chỉ dùng model/command nội bộ, không giả lập Backend DTO.

## 7. Quy tắc thêm code mới

1. Xác định feature sở hữu use case.
2. Nếu code chỉ dùng trong feature đó, đặt dưới feature.
3. Nếu được ít nhất hai feature dùng, đặt vào root area phù hợp như `components/common`, `utils` hoặc `services`.
4. Type dùng giữa nhiều module của feature vào `types/<use-case>.types.ts`; type file-local tiếp tục colocate.
5. Không tạo scaffold hoặc `.gitkeep` rỗng.

## 8. Kiểm tra kiến trúc

`tests/architecture/frontendStructure.test.ts` chặn page/component vượt tầng, root service import feature, endpoint literal, exported contract nằm ngoài `types/`, utility import chéo feature, DTO viết tay, nested/barrel types ngoài Auth và scaffold cũ.

Verification chuẩn:

```powershell
npm run typecheck
npm run test:typecheck
npm test
npm run lint
npm run check:api
npm run build
docker build .
```

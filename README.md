# Lớp học thêm (Class-Admin)

Ứng dụng quản lý lớp học thêm. Hiện mới có giao diện phần lõi, chạy bằng dữ liệu mẫu.

- `frontend/`: Angular 22 (standalone, signals, Vitest)

| Việc | Lệnh |
|---|---|
| Chạy thử | `cd frontend && npm start`, rồi mở http://localhost:4200 |
| Build | `cd frontend && npm run build` |
| Test | `cd frontend && npm test -- --watch=false` |

## Hiện trạng

- Có: chọn vai chủ lớp / giáo viên, tổng quan, lớp, học sinh, học phí, điểm danh, nhận xét, hai theme sáng/tối.
- Dữ liệu nằm trong bộ nhớ (`core/school.store.ts`), tải lại trang là về ban đầu.
- Chọn vai chưa phải đăng nhập. Xác thực và phân quyền thật phải làm ở backend.

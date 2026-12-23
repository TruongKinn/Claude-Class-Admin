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

## Android

App Android đóng gói bản web bằng Capacitor 8 (`frontend/android/`, appId `com.truongkinn.classadmin`).

Cần: Node 22, JDK 21 (biến `JAVA_HOME`), Android SDK có `platforms;android-36` và build-tools 36. Tạo file `frontend/android/local.properties` (không commit), ghi đường dẫn SDK trên máy, ví dụ:

```
sdk.dir=D\:\\Android\\Sdk
```

| Việc | Lệnh (trong `frontend/`) |
|---|---|
| Build web rồi chép vào project Android | `npm run android:sync` |
| Build APK debug (Windows) | `npm run android:apk` |

APK nằm ở `frontend/android/app/build/outputs/apk/debug/app-debug.apk`. Cài vào máy đã bật gỡ lỗi USB: `adb install -r <đường dẫn APK>`.

- Nút Back của Android: quay lại trang trước; ở trang chọn vai hoặc trang chủ của vai thì thoát app (`src/app/core/native.ts`).
- Font chữ tải từ Google Fonts, máy không có mạng sẽ dùng font mặc định.

# Lớp học thêm (Class-Admin)

Quản lý lớp học thêm cho 5 vai: chủ lớp, giáo viên, phụ huynh, học sinh, quản trị nền tảng.

- `backend/`: Java 21, Spring Boot 4.1, PostgreSQL 17, Redis 7, Kafka 4 (hợp đồng API: `backend/API.md`)
- `frontend/`: Angular 22, app Android đóng gói bằng Capacitor 8

## Chạy trên máy

Cần Docker và Node 22.

```powershell
copy .env.example .env
```
```powershell
docker compose --profile app up -d --build
```
```powershell
cd frontend; npm install; npm start
```

Mở http://localhost:4200. API ở http://localhost:8080, tài liệu Swagger ở `/swagger-ui.html`.

Với `SPRING_PROFILES_ACTIVE=dev` hệ thống tạo dữ liệu mẫu và các tài khoản `chulop`, `giaovien`, `phuhuynh`, `hocsinh`, `admin` (mật khẩu mẫu: xem `backend/src/main/java/vn/truongkinn/classadmin/common/DemoSeed.java`).
**Profile dev chỉ để chạy thử:** mật khẩu mẫu công khai và cổng 8080 mở trong mạng nội bộ.

Chạy API ngoài Docker: `docker compose up -d` rồi `cd backend; mvn spring-boot:run "-Dspring-boot.run.profiles=dev"` (cần JDK 21, Maven).

| Việc | Lệnh |
|---|---|
| Test backend (cần Docker) | `cd backend; mvn test` |
| Test giao diện | `cd frontend; npm test -- --watch=false` |

## Bảo mật

- JWT ngắn hạn (15 phút), refresh token dùng một lần; dùng lại token cũ thì thu hồi cả chuỗi.
- Phân quyền theo vai và theo quyền sở hữu; dữ liệu tách theo trung tâm.
- Giới hạn tần suất bằng Redis, khóa 15 phút sau 5 lần sai mật khẩu, ghi audit cho thao tác tiền và quyền.

## Thanh toán

- `sandbox`: cổng giả lập, **không có tiền thật**, chỉ chạy ở profile dev.
- `vnpay`: đã viết theo tài liệu VNPay 2.1.0 nhưng **chưa thử với VNPay** vì cần tài khoản merchant. Đặt `PAYMENT_PROVIDER=vnpay`, `VNPAY_TMN_CODE`, `VNPAY_SECRET`, đăng ký IPN HTTPS `.../api/payments/webhook/vnpay`.

## Android

Cần JDK 21, Android SDK (`platforms;android-36`, build-tools 36) và `frontend/android/local.properties` ghi `sdk.dir`. Trong `frontend/`: `npm run android:apk`. APK ở `android/app/build/outputs/apk/debug/app-debug.apk`.

Máy ảo gọi API ở `http://10.0.2.2:8080`. Máy thật cùng Wi-Fi: ở màn đăng nhập đổi địa chỉ máy chủ thành `http://<IP máy tính>:8080`. Bản release chỉ gọi được https.

## Chưa làm

- Triển khai thật: chưa có cấu hình web server cho bản build (cần proxy `/api` về backend), chưa có HTTPS, chưa có cách tạo tài khoản quản trị đầu tiên ngoài dữ liệu mẫu.
- Chưa có màn hình liệt kê khoản cần hoàn tiền (hiện chỉ ghi trong audit log).
- Chưa gửi Zalo/SMS; thông báo chỉ hiện trong app.
- Giảm giá và đơn giá không lưu theo tháng: đổi giá làm đổi số nợ của tháng cũ.
- "Gợi ý nhận xét bằng AI" là câu mẫu, chưa nối mô hình AI.

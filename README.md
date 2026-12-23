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

Mở http://localhost:4200. API ở http://localhost:8080 (Swagger: `/swagger-ui.html`), Keycloak ở http://localhost:8180 (quản trị mặc định `admin`/`admin`, **đổi trước khi dùng ngoài máy mình**). Lần đầu Keycloak khởi động mất khoảng một phút.

Với `SPRING_PROFILES_ACTIVE=dev` hệ thống tạo dữ liệu mẫu và các tài khoản `chulop`, `giaovien`, `phuhuynh`, `hocsinh`, `admin` (mật khẩu mẫu: xem `backend/src/main/java/vn/truongkinn/classadmin/common/DemoSeed.java`).
**Profile dev chỉ để chạy thử:** mật khẩu mẫu công khai và cổng 8080 mở trong mạng nội bộ.

Chạy API ngoài Docker: `docker compose up -d` rồi `cd backend; mvn spring-boot:run "-Dspring-boot.run.profiles=dev"` (cần JDK 21, Maven).

| Việc | Lệnh |
|---|---|
| Test backend (cần Docker) | `cd backend; mvn test` |
| Test giao diện | `cd frontend; npm test -- --watch=false` |

## Đăng nhập và bảo mật

- Keycloak 26.8 giữ mật khẩu; web và app đăng nhập bằng OIDC Authorization Code + PKCE. Realm ở `keycloak/realm.json`.
- API kiểm chữ ký, issuer và audience của token; vai, trung tâm và trạng thái khóa lấy từ database ở mỗi request.
- Refresh token dùng một lần; khóa 15 phút sau 5 lần sai; giới hạn tần suất đăng ký và API bằng Redis; ghi audit.
- Keycloak chỉ nạp realm ở lần chạy đầu. Sửa `realm.json` sau đó thì chỉnh trên trang quản trị, hoặc xóa volume `kcdata`.

Trang đăng nhập của Keycloak dùng theme riêng ở `keycloak/themes/classadmin`, theo theme, chế độ sáng/tối và ngôn ngữ đang chọn trong app (không theo màu tự chọn). Đổi bảng màu trong `themes.ts` thì chạy lại `node --experimental-strip-types keycloak/themes/generate-css.mjs`.

## Đồng bộ app và Keycloak

| Thay đổi | Đường đi |
|---|---|
| Tạo tài khoản, đặt lại mật khẩu | App gọi thẳng Keycloak (mật khẩu không qua Kafka) |
| Khóa/mở tài khoản, khóa trung tâm | Outbox → topic `classadmin.identity` → Keycloak |
| Sửa trên Keycloak (khóa, đổi tên, xóa) | Job `identity-pull` (mỗi phút) → `classadmin.identity-inbound` → database |
| Sót hoặc lệch | Job `identity-reconcile` (mỗi giờ) |

Vai và trung tâm chỉ sửa được trong app. Tài khoản tạo thẳng trên Keycloak không dùng được app.

## Job định kỳ

Vai quản trị nền tảng, menu **Công việc**: bật/tắt, chạy ngay, xem lịch sử. Scheduler phát lượt chạy vào topic `classadmin.jobs`; supervisor thử lại (giãn dần), phát hiện lượt treo, hết lượt thử thì đánh dấu thất bại và phát `classadmin.jobs.alerts`. Job `fee-reminder` mặc định tắt vì gửi tin cho phụ huynh.

## Thanh toán

- `sandbox`: cổng giả lập, **không có tiền thật**, chỉ chạy ở profile dev.
- `vnpay`: đã viết theo tài liệu VNPay 2.1.0 nhưng **chưa thử với VNPay** vì cần tài khoản merchant. Đặt `PAYMENT_PROVIDER=vnpay`, `VNPAY_TMN_CODE`, `VNPAY_SECRET`, đăng ký IPN HTTPS `.../api/payments/webhook/vnpay`.

## Android

Cần JDK 21, Android SDK (`platforms;android-36`, build-tools 36) và `frontend/android/local.properties` ghi `sdk.dir`. Trong `frontend/`: `npm run android:apk`. APK ở `android/app/build/outputs/apk/debug/app-debug.apk`.

Máy ảo hoặc điện thoại cắm USB, chuyển hai cổng về máy tính rồi giữ địa chỉ mặc định:

```powershell
adb reverse tcp:8080 tcp:8080; adb reverse tcp:8180 tcp:8180
```

Dùng qua Wi-Fi thì đặt `KC_PUBLIC_URL=http://<IP máy tính>:8180` và đổi địa chỉ máy chủ ở màn đăng nhập; trình duyệt có thể chặn cookie đăng nhập của Keycloak qua http, nên cách chắc chắn là HTTPS. Bản release chỉ gọi được https.

## Chưa làm

- Triển khai thật: chưa có cấu hình web server cho bản build (cần proxy `/api` về backend), chưa có HTTPS, chưa có cách tạo tài khoản quản trị đầu tiên ngoài dữ liệu mẫu.
- Cảnh báo job thất bại mới dừng ở topic Kafka và trang Công việc, chưa gửi email hay tin nhắn.
- Chưa có màn hình liệt kê khoản cần hoàn tiền (hiện chỉ ghi trong audit log).
- Chưa gửi Zalo/SMS; thông báo chỉ hiện trong app.
- Giảm giá và đơn giá không lưu theo tháng: đổi giá làm đổi số nợ của tháng cũ.
- "Gợi ý nhận xét bằng AI" là câu mẫu, chưa nối mô hình AI.

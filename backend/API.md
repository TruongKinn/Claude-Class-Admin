# Hợp đồng API

Gốc `/api`. JSON. Cần `Authorization: Bearer <accessToken>` trừ khi ghi "công khai".
Lỗi: ProblemDetail `{status, detail, code, fields?}`; `detail` là tiếng Việt, hiện được cho người dùng.
Mã: 400 invalid/bad_request, 401 session_expired/bad_credentials, 402 pro_required, 403 forbidden, 404 not_found (gồm cả dữ liệu không thuộc quyền), 409 conflict, 429 rate_limited/locked.
Kiểu: id = UUID; tiền = số nguyên VND; `month` = "yyyy-MM" (bỏ trống = tháng này, giờ VN); ngày = "yyyy-MM-dd"; giờ = "HH:mm"; thứ = "T2".."T7","CN".
POST tạo mới trả 201 và đối tượng vừa tạo; thao tác không có kết quả trả 204. DELETE trả 204.
Vai: O=OWNER, T=TEACHER, P=PARENT, S=STUDENT, A=ADMIN. T chỉ lớp mình dạy, P chỉ con mình, S chỉ mình. (Pro) = cần gói Pro, O nhận 402 nếu chưa có.

## auth (đã có)
- Đăng nhập, làm mới, đăng xuất, đổi mật khẩu: qua Keycloak (OIDC + PKCE). GET /public/config (công khai) -> {url,realm,clientId}
- GET /auth/me -> {id,username,fullName,role,tenantId}

## tài khoản, trung tâm, nền tảng (module auth + platform)
- POST /auth/register {centerName,fullName,username(4-60, a-z0-9._),password(>=8)} (công khai) -> {username}; tạo trung tâm mới + chủ lớp
- GET /users (O) -> [{id,username,fullName,role,active}] ; POST /users (O) {username,password,fullName,role: TEACHER|PARENT|STUDENT, staffId?, studentIds?[]} 
  (TEACHER gắn staffId; PARENT gắn studentIds; STUDENT đúng 1 studentId) ; PATCH /users/{id} (O) {active?, password?}
- GET /tenant (O,T,P,S) -> {id,name,plan:FREE|PRO,pro:boolean,proUntil,trialUsed,pricePerSession,classLimit: 2|null}
- POST /tenant/trial (O) -> như GET /tenant; dùng thử 14 ngày, một lần
- PATCH /tenant (O) {name?, pricePerSession?}
- GET /admin/tenants (A) -> [{id,name,plan,pro,active,paid,createdAt}] ; POST /admin/tenants (A) {name,ownerUsername,ownerPassword,ownerName}
- PATCH /admin/tenants/{id} (A) {plan?, active?} ; GET /admin/summary (A) -> {tenants,active,monthlyRevenue}
  (paid = đã có đơn PLAN thành công trong tháng; Pro giá 500000/tháng)

## lớp, học sinh, học phí (module school)
- GET /classes (O,T,P,S) -> [{id,name,days[],time,teacherId,teacherName,studentCount}]
- POST /classes (O) {name,days[],time,teacherId?} (Free tối đa 2 lớp -> 402) ; PUT /classes/{id} (O) ; DELETE /classes/{id} (O, chỉ khi không còn học sinh)
- GET /students?classId= (O,T,P,S) -> [Student] ; GET /students/{id} -> Student
  Student = {id,name,classId,note,discount,present(boolean|null: buổi gần nhất),sessions,missed,paidSessions,reportedSessions,fee,paid,due,status:NONE|PAID|PENDING|UNPAID}
  (với T: fee,paid,due = 0 và status vẫn đúng)
- POST /students (O) {classId,name} ; DELETE /students/{id} (O, xóa mềm) ; PUT /students/{id}/note (O,T) {note} ; POST /students/{id}/discount (O) -> Student (bật/tắt 10%)
- GET /classes/{id}/attendance?date= (O,T) -> {date, saved, records:[{studentId,present}]}
- PUT /classes/{id}/attendance (O,T) {date?, absentStudentIds[]} -> 204 ; ngày hôm nay mặc định, không cho ngày tương lai; lưu lại cùng ngày không cộng thêm buổi; báo phụ huynh khi lưu lần đầu
- GET /fees/summary?month= (O) -> {month,collected,outstanding,unpaidStudents,pendingStudents,history:[{month,collected}] 6 tháng cũ->mới}
- POST /fees/{studentId}/collect (O) {month?} -> {amount,sessions} ; thu số buổi phụ huynh đã báo, hoặc toàn bộ còn nợ
- POST /fees/{studentId}/undo (O) {month?} 204 ; hủy phiếu thu gần nhất (không hủy được phiếu qua cổng -> 409)
- POST /fees/{studentId}/report (P) {month?} 204 ; phụ huynh báo đã chuyển khoản
- POST /fees/{studentId}/remind (O) 204 ; gửi thông báo nhắc ; POST /fees/remind-all (O, Pro) -> {count}
- GET /fees/risk (O) -> [{studentId,name,classId,missed,presentLast,unpaid,level:HIGH|MEDIUM}] ; chưa Pro thì name = null
- GET /reports/revenue?month= (O) -> [{classId,className,collected,expected}]

## vận hành (module center)
- GET/POST /staff (O) {name,job} ; PUT /staff/{id} {name,job,level,major,unit} ; DELETE /staff/{id} -> Staff={id,name,job,level,major,unit,userId}
- (Pro) GET/POST /leads {name,need} -> {id,name,need,step:0..3} ; POST /leads/{id}/advance {classId?} (bước 3 tạo học sinh, cần classId)
- GET/POST /slots (O; T,P,S chỉ GET lớp của mình) {classId,day,time,room} -> {..,id,status:NORMAL|OFF|MAKEUP} ; trùng phòng -> 409 ; POST /slots/{id}/off ; POST /slots/{id}/makeup (chuyển sang CN) ; cả hai gửi thông báo lớp
- GET/POST /rooms (O) {name,capacity}
- GET /bills?month= (O) -> [{studentId,name,code,amount,discount,status}] ; POST /bills/send (O) -> {count}
- (Pro) GET /payroll?month= -> [{id,staffId,name,sessions,amount,paid}] (200000/buổi) ; POST /payroll/{id}/pay 204
- (Pro) GET /cashflow?month= -> {income,expense,balance,expenses:[{id,name,amount}]} ; POST /expenses {name,amount,month?}
- GET /legal (O) -> {registered,address,phone,place,mode,minutes,published,report03Sent} ; PUT /legal (O) {address,phone,place,mode,minutes} ; POST /legal/register 204
- POST /legal/publish (O, Pro) {signature} 204 (lưu chuỗi published) ; POST /legal/report03 (T, khi trung tâm Pro) {relation} 204 ; GET /legal/report03 (T) -> {sent,place,mode,classes:[{name,days[],time}]}

## học tập (module learning)
- GET /homeworks (O,T,S,P) -> [{id,classId,title,due,submissions:[{studentId,answer,score}]}] (S,P chỉ thấy bài nộp của mình/con)
- POST /homeworks (O,T) {classId,title,due} ; POST /homeworks/{id}/submission (S) {answer} (đã chấm thì 409) ; PUT /homeworks/{id}/submissions/{studentId}/score (O,T) {score 0..10}
- GET /leaves (O,T,P) -> [{id,studentId,studentName,date,reason,status:PENDING|APPROVED|REJECTED}] ; POST /leaves (P) {studentId,date,reason} ; POST /leaves/{id}/decide (O,T) {approve:boolean}
- GET /notices (O,T,P,S) -> [{id,body,createdAt}] (P,S: chỉ thông báo cho mình/con, lớp mình, hoặc cả trung tâm)
- GET /marks?month= (O,T,P,S) -> [{studentId,score}] ; PUT /marks/{studentId} (O,T) {score,month?}
- (Pro) GET/POST /questions (O,T) {body} -> {id,body,level:EASY|MEDIUM|HARD} ; DELETE /questions/{id}
- (Pro) GET /exams (O,T) ; POST /exams (O) (tạo từ ngân hàng) ; POST /exams/{id}/toggle (O) -> {id,name,questionCount,open} ; S GET /exams/open (không cần Pro ở vai S)
- GET /documents (O,T,S,P; S,P chỉ cái đã chia sẻ) -> {id,name,shared} ; POST /documents (O,T) {name} ; POST /documents/{id}/toggle (O,T)

## thanh toán (module payment)
- POST /payments/tuition (P) header `Idempotency-Key`; {studentId,month?} -> Order ; số tiền do server tính
- POST /payments/plan (O) header `Idempotency-Key` -> Order (Pro 1 tháng, 500000)
- GET /payments/{id} (người tạo hoặc O cùng trung tâm) -> Order ; GET /payments (O) -> [Order]
  Order = {id,kind:TUITION|PLAN,amount,status:PENDING|PAID|FAILED|EXPIRED,provider,payUrl|null,qrContent,expiresAt}
- POST /payments/webhook/sandbox (công khai, ký HMAC-SHA256) ; GET /payments/webhook/vnpay (công khai, IPN của VNPay)
- POST /payments/{id}/sandbox-complete {success:boolean} (người tạo; CHỈ khi provider=sandbox, ngược lại 404)

## job và đồng bộ (vai ADMIN)
- GET /admin/jobs -> [{name,description,cron,enabled,nextRunAt,last}] ; GET /admin/jobs/{name}/runs
- PATCH /admin/jobs/{name} {enabled?,cron?} ; POST /admin/jobs/{name}/run (202; đang chạy -> 409)
- GET /admin/sync -> {synced,pending,error}

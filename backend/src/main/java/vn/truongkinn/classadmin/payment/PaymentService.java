package vn.truongkinn.classadmin.payment;

import java.text.NumberFormat;
import java.time.Duration;
import java.time.Instant;
import java.time.ZonedDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.truongkinn.classadmin.common.ApiException;
import vn.truongkinn.classadmin.common.Audit;
import vn.truongkinn.classadmin.common.Outbox;
import vn.truongkinn.classadmin.domain.OrderKind;
import vn.truongkinn.classadmin.domain.OrderStatus;
import vn.truongkinn.classadmin.domain.PaymentMethod;
import vn.truongkinn.classadmin.domain.PaymentOrder;
import vn.truongkinn.classadmin.domain.Plan;
import vn.truongkinn.classadmin.domain.Receipt;
import vn.truongkinn.classadmin.domain.Role;
import vn.truongkinn.classadmin.domain.Student;
import vn.truongkinn.classadmin.domain.Tenant;
import vn.truongkinn.classadmin.repo.PaymentOrderRepository;
import vn.truongkinn.classadmin.repo.StudentRepository;
import vn.truongkinn.classadmin.repo.TenantRepository;
import vn.truongkinn.classadmin.school.FeeService;
import vn.truongkinn.classadmin.school.Months;
import vn.truongkinn.classadmin.security.Access;
import vn.truongkinn.classadmin.security.CurrentUser;

@Service
class PaymentService {
  static final long PRO_PRICE = 500_000;
  static final Duration TTL = Duration.ofMinutes(15);

  record Order(
      UUID id,
      OrderKind kind,
      long amount,
      OrderStatus status,
      String provider,
      String payUrl,
      String qrContent,
      Instant expiresAt) {}

  record Event(
      UUID eventId,
      UUID orderId,
      UUID tenantId,
      OrderKind kind,
      UUID studentId,
      long amount,
      OrderStatus status,
      Instant at) {}

  enum Outcome { DONE, ALREADY, NOT_FOUND, BAD_AMOUNT }

  private final PaymentOrderRepository orders;
  private final StudentRepository students;
  private final TenantRepository tenants;
  private final FeeService fees;
  private final Access access;
  private final CurrentUser me;
  private final PaymentGateway gateway;
  private final Outbox outbox;
  private final Audit audit;
  private final JdbcClient jdbc;

  PaymentService(
      PaymentOrderRepository orders,
      StudentRepository students,
      TenantRepository tenants,
      FeeService fees,
      Access access,
      CurrentUser me,
      PaymentGateway gateway,
      Outbox outbox,
      Audit audit,
      JdbcClient jdbc) {
    this.orders = orders;
    this.students = students;
    this.tenants = tenants;
    this.fees = fees;
    this.access = access;
    this.me = me;
    this.gateway = gateway;
    this.outbox = outbox;
    this.audit = audit;
    this.jdbc = jdbc;
  }

  @Transactional
  public Order tuition(String key, UUID studentId, String month, String ip) {
    String m = month == null ? Months.current() : month;
    Student s = access.requireStudent(studentId);
    PaymentOrder old = replay(key);
    if (old != null) {
      // Không gửi month thì chấp nhận tháng của đơn cũ (gọi lại lúc vừa sang tháng).
      if (old.getKind() != OrderKind.TUITION
          || !Objects.equals(old.getStudentId(), studentId)
          || (month != null && !month.equals(old.getMonth()))) {
        throw reused();
      }
      return view(old, ip);
    }
    int sessions = fees.balance(s, m).unpaidSessions();
    long amount = fees.amountOf(s, sessions);
    if (sessions <= 0 || amount <= 0) throw ApiException.conflict("Không còn học phí phải đóng.");
    PaymentOrder o = draft(key, OrderKind.TUITION, amount);
    o.setStudentId(s.getId());
    o.setMonth(m);
    o.setSessions(sessions);
    return save(o, ip);
  }

  @Transactional
  public Order plan(String key, String ip) {
    PaymentOrder old = replay(key);
    if (old != null) {
      if (old.getKind() != OrderKind.PLAN) throw reused();
      return view(old, ip);
    }
    return save(draft(key, OrderKind.PLAN, PRO_PRICE), ip);
  }

  /** Khóa theo (người tạo, khóa) để hai lần gọi cùng lúc chỉ tạo một đơn. */
  private PaymentOrder replay(String key) {
    jdbc.sql("select pg_advisory_xact_lock(hashtextextended(?, 0))")
        .params(me.id() + ":" + key)
        .query((rs, n) -> 0)
        .single();
    return orders
        .findByCreatedByAndIdempotencyKey(me.id(), key)
        .filter(o -> o.getTenantId().equals(me.tenantId()))
        .orElse(null);
  }

  private static ApiException reused() {
    return ApiException.conflict("Idempotency-Key đã dùng cho một yêu cầu khác.");
  }

  private PaymentOrder draft(String key, OrderKind kind, long amount) {
    PaymentOrder o = new PaymentOrder();
    o.setTenantId(me.tenantId());
    o.setKind(kind);
    o.setAmount(amount);
    o.setProvider(gateway.name());
    o.setProviderRef(PaymentGateway.reference(o.getId()));
    o.setIdempotencyKey(key);
    o.setCreatedBy(me.id());
    o.setExpiresAt(o.getCreatedAt().plus(TTL));
    return o;
  }

  private Order save(PaymentOrder o, String ip) {
    orders.save(o);
    audit.log(o.getTenantId(), me.id(), "payment.create", "order=" + o.getId() + " " + o.getAmount());
    return view(o, ip);
  }

  @Transactional(readOnly = true)
  public Order get(UUID id, String ip) {
    PaymentOrder o =
        orders
            .findByIdAndTenantId(id, me.tenantId())
            .filter(x -> me.role() == Role.OWNER || x.getCreatedBy().equals(me.id()))
            .orElseThrow(ApiException::notFound);
    return view(o, ip);
  }

  @Transactional(readOnly = true)
  public List<Order> list(String ip) {
    return orders.findTop50ByTenantIdOrderByCreatedAtDesc(me.tenantId()).stream()
        .map(o -> view(o, ip))
        .toList();
  }

  private static boolean expired(PaymentOrder o) {
    return o.getStatus() == OrderStatus.PENDING && !o.getExpiresAt().isAfter(Instant.now());
  }

  /** payUrl chỉ trả cho người tạo, khi đơn còn trả được. */
  private Order view(PaymentOrder o, String ip) {
    OrderStatus status = expired(o) ? OrderStatus.EXPIRED : o.getStatus();
    String url =
        status == OrderStatus.PENDING
                && o.getProvider().equals(gateway.name())
                && o.getCreatedBy().equals(me.id())
            ? gateway.payUrl(o, ip)
            : null;
    return new Order(
        o.getId(),
        o.getKind(),
        o.getAmount(),
        status,
        o.getProvider(),
        url,
        url != null ? url : PaymentGateway.reference(o.getId()),
        o.getExpiresAt());
  }

  /** Người tạo tự xác nhận đơn ở cổng giả lập. */
  @Transactional
  public Order complete(UUID id, boolean success, String ip) {
    PaymentOrder o =
        orders
            .lockById(id)
            .filter(x -> x.getTenantId().equals(me.tenantId()))
            .filter(x -> x.getCreatedBy().equals(me.id()))
            .filter(x -> x.getProvider().equals("sandbox"))
            .orElseThrow(ApiException::notFound);
    if (expired(o)) throw ApiException.conflict("Đơn đã hết hạn, hãy tạo đơn mới.");
    OrderStatus wanted = success ? OrderStatus.PAID : OrderStatus.FAILED;
    if (o.getStatus() == OrderStatus.PENDING) {
      apply(o, success, null);
    } else if (o.getStatus() != wanted) {
      throw ApiException.conflict("Đơn đã được xử lý.");
    }
    return view(o, ip);
  }

  /**
   * Xử lý webhook đã kiểm chữ ký. Trả kết quả thay vì ném lỗi để nhật ký không bị hủy theo giao
   * dịch. Tiền về sau khi đơn hết hạn hoặc từng báo lỗi vẫn được ghi nhận, không bỏ mất.
   */
  @Transactional
  public Outcome settle(PaymentGateway.Notification n) {
    PaymentOrder o = n.orderId() == null ? null : orders.lockById(n.orderId()).orElse(null);
    if (o == null || !o.getProvider().equals(gateway.name())) return Outcome.NOT_FOUND;
    if (n.amount() != o.getAmount()) {
      audit.log(o.getTenantId(), o.getCreatedBy(), "payment.amount_mismatch",
          "order=" + o.getId() + " got=" + n.amount());
      return Outcome.BAD_AMOUNT;
    }
    if (o.getStatus() == OrderStatus.PAID || (o.getStatus() == OrderStatus.FAILED && !n.success())) {
      return Outcome.ALREADY;
    }
    apply(o, n.success(), n.transactionId());
    return Outcome.DONE;
  }

  /** Gọi khi đã khóa đơn. */
  private void apply(PaymentOrder o, boolean success, String transactionId) {
    o.setStatus(success ? OrderStatus.PAID : OrderStatus.FAILED);
    if (success) {
      o.setPaidAt(Instant.now());
      if (o.getKind() == OrderKind.TUITION) payTuition(o);
      else extendPro(o);
    }
    String txn = transactionId == null ? "" : " txn=" + transactionId;
    String target = "order=" + o.getId() + txn;
    audit.log(o.getTenantId(), o.getCreatedBy(), success ? "payment.paid" : "payment.failed",
        target.substring(0, Math.min(120, target.length())));
    outbox.publish(
        Outbox.PAYMENTS,
        o.getId().toString(),
        new Event(UUID.randomUUID(), o.getId(), o.getTenantId(), o.getKind(), o.getStudentId(),
            o.getAmount(), o.getStatus(), Instant.now()));
  }

  private void payTuition(PaymentOrder o) {
    Student s = students.findByIdAndTenantId(o.getStudentId(), o.getTenantId()).orElseThrow();
    Receipt r =
        fees.collect(s, o.getMonth(), o.getSessions(), PaymentMethod.GATEWAY, o.getCreatedBy(), o.getId());
    // Phiếu thu ghi theo số tiền thực nhận (giá có thể đã đổi sau khi tạo đơn). Nếu một phần hay
    // toàn bộ số buổi đã được thu tay thì phần dư phải hoàn lại.
    long used = r == null ? 0 : o.getAmount() * r.getSessions() / o.getSessions();
    if (r != null) r.setAmount(used);
    long excess = o.getAmount() - used;
    if (excess > 0) refundNeeded(o, excess);
    String body = "Đã nhận " + vnd(o.getAmount()) + " học phí tháng " + o.getMonth() + " của " + s.getName() + ".";
    if (excess > 0) {
      body += " Có " + vnd(excess) + " đóng trùng, trung tâm sẽ hoàn lại.";
    }
    outbox.notice(o.getTenantId(), s.getId(), null, body);
  }

  private void extendPro(PaymentOrder o) {
    jdbc.sql("select id from tenants where id = ? for update")
        .params(o.getTenantId())
        .query(UUID.class)
        .single();
    Tenant t = tenants.findById(o.getTenantId()).orElseThrow();
    if (t.getPlan() == Plan.PRO && t.getProUntil() == null) {
      refundNeeded(o, o.getAmount()); // đã là Pro không thời hạn
      return;
    }
    Instant now = Instant.now();
    // Đang còn hạn (kể cả dùng thử) thì cộng nối tiếp.
    Instant from =
        t.getPlan() == Plan.PRO && t.getProUntil().isAfter(now) ? t.getProUntil() : now;
    t.setProUntil(ZonedDateTime.ofInstant(from, Months.ZONE).plusMonths(1).toInstant());
    t.setPlan(Plan.PRO);
  }

  private void refundNeeded(PaymentOrder o, long amount) {
    audit.log(o.getTenantId(), o.getCreatedBy(), "payment.refund_needed",
        "order=" + o.getId() + " amount=" + amount);
  }

  private static String vnd(long amount) {
    return NumberFormat.getIntegerInstance(Locale.forLanguageTag("vi-VN")).format(amount) + "đ";
  }

  @Scheduled(fixedDelay = 60_000)
  @Transactional
  public void expire() {
    jdbc.sql("update payment_orders set status = 'EXPIRED', version = version + 1 where status = 'PENDING' and expires_at <= now()")
        .update();
  }
}

package vn.truongkinn.classadmin.school;

import java.text.NumberFormat;
import java.time.Instant;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.truongkinn.classadmin.common.ApiException;
import vn.truongkinn.classadmin.common.Audit;
import vn.truongkinn.classadmin.common.Outbox;
import vn.truongkinn.classadmin.domain.PaymentMethod;
import vn.truongkinn.classadmin.domain.Receipt;
import vn.truongkinn.classadmin.domain.Student;
import vn.truongkinn.classadmin.repo.ClassRoomRepository;
import vn.truongkinn.classadmin.repo.ReceiptRepository;
import vn.truongkinn.classadmin.repo.StudentRepository;
import vn.truongkinn.classadmin.security.Access;
import vn.truongkinn.classadmin.security.CurrentUser;

/**
 * Nghiệp vụ thu học phí. Mọi phép tính tiền đi qua FeeService. Không cache số liệu tiền: phiếu thu,
 * điểm danh, đơn giá thay đổi từ nhiều phân hệ nên không xóa cache chắc chắn được.
 */
@Service
@Transactional
public class TuitionService {
  public record Point(String month, long collected) {}

  public record Summary(
      String month, long collected, long outstanding, int unpaidStudents, int pendingStudents, List<Point> history) {}

  public record Collected(long amount, int sessions) {}

  public record Risk(
      UUID studentId, String name, UUID classId, int missed, boolean presentLast, boolean unpaid, String level) {}

  public record Revenue(UUID classId, String className, long collected, long expected) {}

  private final FeeService fees;
  private final Access access;
  private final CurrentUser me;
  private final StudentRepository students;
  private final ClassRoomRepository classes;
  private final ReceiptRepository receipts;
  private final JdbcClient jdbc;
  private final Outbox outbox;
  private final Audit audit;

  public TuitionService(
      FeeService fees,
      Access access,
      CurrentUser me,
      StudentRepository students,
      ClassRoomRepository classes,
      ReceiptRepository receipts,
      JdbcClient jdbc,
      Outbox outbox,
      Audit audit) {
    this.fees = fees;
    this.access = access;
    this.me = me;
    this.students = students;
    this.classes = classes;
    this.receipts = receipts;
    this.jdbc = jdbc;
    this.outbox = outbox;
    this.audit = audit;
  }

  static String month(String month) {
    if (month == null || month.isBlank()) return Months.current();
    if (!month.matches("20\\d{2}-(0[1-9]|1[0-2])")) throw ApiException.bad("Tháng phải có dạng yyyy-MM.");
    return month;
  }

  @Transactional(readOnly = true)
  public Summary summary(String requested) {
    String month = month(requested);
    UUID tenant = me.tenantId();
    var active = students.findByTenantIdAndRemovedAtIsNull(tenant);
    var balances = fees.balances(tenant, active, month).values();
    YearMonth end = YearMonth.parse(month);
    Map<String, Long> sums = new HashMap<>();
    // Tính cả phiếu thu của học sinh đã xóa: tiền đó đã thu thật.
    jdbc.sql("select month, sum(amount) from receipts where tenant_id = ? and cancelled_at is null and month between ? and ? group by month")
        .params(tenant, end.minusMonths(5).toString(), month)
        .query(rs -> {
          sums.put(rs.getString(1), rs.getLong(2));
        });
    List<Point> history = new ArrayList<>();
    for (int i = 5; i >= 0; i--) {
      String m = end.minusMonths(i).toString();
      history.add(new Point(m, sums.getOrDefault(m, 0L)));
    }
    return new Summary(
        month,
        sums.getOrDefault(month, 0L),
        balances.stream().mapToLong(FeeService.Balance::due).sum(),
        (int) balances.stream().filter(b -> b.status().equals("UNPAID")).count(),
        (int) balances.stream().filter(b -> b.status().equals("PENDING")).count(),
        history);
  }

  public Collected collect(UUID studentId, String requested) {
    String month = month(requested);
    Student s = access.requireStudent(studentId);
    fees.lock(s.getId());
    var method = fees.balance(s, month).reportedSessions() > 0 ? PaymentMethod.TRANSFER : PaymentMethod.CASH;
    Receipt r = fees.collect(s, month, null, method, me.id(), null);
    if (r == null) throw ApiException.conflict("Không còn khoản nào để thu.");
    audit.log(s.getTenantId(), me.id(), "fee.collect", studentId + " " + month + " " + r.getAmount());
    outbox.notice(s.getTenantId(), s.getId(), null,
        "Đã nhận học phí tháng " + label(month) + " của " + s.getName() + ": " + money(r.getAmount()) + ".");
    return new Collected(r.getAmount(), r.getSessions());
  }

  public void undo(UUID studentId, String requested) {
    String month = month(requested);
    Student s = access.requireStudent(studentId);
    fees.lock(s.getId());
    Receipt r = receipts.findByStudentIdAndMonthAndCancelledAtIsNullOrderByCreatedAtDesc(s.getId(), month).stream()
        .findFirst()
        .orElseThrow(() -> ApiException.conflict("Chưa có lần thu nào để hủy."));
    if (r.getMethod() == PaymentMethod.GATEWAY || r.getPaymentOrderId() != null) {
      throw ApiException.conflict("Không hủy được phiếu thu qua cổng thanh toán.");
    }
    r.setCancelledAt(Instant.now());
    audit.log(s.getTenantId(), me.id(), "fee.undo", studentId + " " + month + " " + r.getAmount());
    outbox.notice(s.getTenantId(), s.getId(), null,
        "Đã hủy ghi nhận thu " + money(r.getAmount()) + " học phí tháng " + label(month) + " của " + s.getName() + ".");
  }

  /** Phụ huynh báo đã chuyển toàn bộ số buổi còn nợ; chưa tính là đã thu. */
  public void report(UUID studentId, String requested) {
    String month = month(requested);
    Student s = access.requireStudent(studentId);
    fees.lock(s.getId());
    int unpaid = fees.balance(s, month).unpaidSessions();
    if (unpaid <= 0) throw ApiException.conflict("Không còn học phí cần đóng.");
    jdbc.sql(
            "insert into payment_reports(student_id, month, tenant_id, sessions) values (?, ?, ?, ?)"
                + " on conflict (student_id, month) do update set sessions = excluded.sessions, created_at = now()")
        .params(s.getId(), month, s.getTenantId(), unpaid)
        .update();
    audit.log(s.getTenantId(), me.id(), "fee.report", studentId + " " + month);
  }

  public void remind(UUID studentId) {
    Student s = access.requireStudent(studentId);
    String month = Months.current();
    long due = fees.balance(s, month).due();
    if (due <= 0) throw ApiException.conflict("Học sinh không còn nợ học phí.");
    notifyDue(s, month, due);
  }

  /** Chỉ nhắc người chưa đóng; người đã báo chuyển tiền đang chờ xác nhận thì bỏ qua. */
  public int remindAll() {
    access.requirePro();
    UUID tenant = me.tenantId();
    String month = Months.current();
    var active = students.findByTenantIdAndRemovedAtIsNull(tenant);
    var balances = fees.balances(tenant, active, month);
    int count = 0;
    for (Student s : active) {
      var b = balances.get(s.getId());
      if (b.status().equals("UNPAID") && b.due() > 0) {
        notifyDue(s, month, b.due());
        count++;
      }
    }
    return count;
  }

  @Transactional(readOnly = true)
  public List<Risk> risk() {
    UUID tenant = me.tenantId();
    boolean pro = access.isPro();
    var active = students.findByTenantIdAndRemovedAtIsNull(tenant);
    var balances = fees.balances(tenant, active, Months.current());
    var last = StudentService.lastPresence(jdbc, tenant);
    List<Risk> out = new ArrayList<>();
    for (Student s : active) {
      var b = balances.get(s.getId());
      boolean present = last.getOrDefault(s.getId(), true);
      if (b.absent() == 0 && present) continue;
      out.add(new Risk(s.getId(), pro ? s.getName() : null, s.getClassId(), b.absent(), present,
          b.due() > 0, b.absent() > 1 ? "HIGH" : "MEDIUM"));
    }
    out.sort(Comparator.comparingInt(Risk::missed).reversed());
    return out;
  }

  /** Dự thu = đã thu (gồm học sinh đã xóa) + còn nợ của học sinh đang học. */
  @Transactional(readOnly = true)
  public List<Revenue> revenue(String requested) {
    String month = month(requested);
    UUID tenant = me.tenantId();
    Map<UUID, Long> collected = new HashMap<>();
    jdbc.sql(
            "select s.class_id, sum(r.amount) from receipts r join students s on s.id = r.student_id"
                + " where r.tenant_id = ? and r.month = ? and r.cancelled_at is null group by s.class_id")
        .params(tenant, month)
        .query(rs -> {
          collected.put(rs.getObject(1, UUID.class), rs.getLong(2));
        });
    var active = students.findByTenantIdAndRemovedAtIsNull(tenant);
    var balances = fees.balances(tenant, active, month);
    Map<UUID, Long> due = new HashMap<>();
    for (Student s : active) due.merge(s.getClassId(), balances.get(s.getId()).due(), Long::sum);
    return classes.findByTenantId(tenant).stream()
        .sorted(Comparator.comparing(c -> c.getName()))
        .map(c -> {
          long got = collected.getOrDefault(c.getId(), 0L);
          return new Revenue(c.getId(), c.getName(), got, got + due.getOrDefault(c.getId(), 0L));
        })
        .toList();
  }

  private void notifyDue(Student s, String month, long due) {
    outbox.notice(s.getTenantId(), s.getId(), null,
        "Nhắc đóng học phí tháng " + label(month) + " của " + s.getName() + ": " + money(due) + ".");
  }

  private static String label(String month) {
    return month.substring(5) + "/" + month.substring(0, 4);
  }

  private static String money(long amount) {
    return NumberFormat.getIntegerInstance(Locale.of("vi", "VN")).format(amount) + "đ";
  }
}

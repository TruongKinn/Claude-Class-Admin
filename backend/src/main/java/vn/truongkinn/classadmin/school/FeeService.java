package vn.truongkinn.classadmin.school;

import java.time.YearMonth;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.truongkinn.classadmin.domain.PaymentMethod;
import vn.truongkinn.classadmin.domain.Receipt;
import vn.truongkinn.classadmin.domain.Student;
import vn.truongkinn.classadmin.repo.ReceiptRepository;
import vn.truongkinn.classadmin.repo.StudentRepository;
import vn.truongkinn.classadmin.repo.TenantRepository;

/**
 * Học phí theo tháng: số buổi = số ngày đã điểm danh (vắng vẫn tính) cộng phần điều chỉnh. Đây là
 * nơi duy nhất tính tiền; client không bao giờ được gửi số tiền lên.
 */
@Service
public class FeeService {
  public record Balance(
      int sessions, int absent, int paidSessions, int reportedSessions, long fee, long paid, long due) {
    public int unpaidSessions() {
      return Math.max(0, sessions - paidSessions);
    }

    /** NONE, PAID, PENDING, UNPAID */
    public String status() {
      if (sessions == 0) return "NONE";
      if (unpaidSessions() == 0) return "PAID";
      return reportedSessions > 0 ? "PENDING" : "UNPAID";
    }
  }

  private final JdbcClient jdbc;
  private final ReceiptRepository receipts;
  private final StudentRepository students;
  private final TenantRepository tenants;

  public FeeService(
      JdbcClient jdbc,
      ReceiptRepository receipts,
      StudentRepository students,
      TenantRepository tenants) {
    this.jdbc = jdbc;
    this.receipts = receipts;
    this.students = students;
    this.tenants = tenants;
  }

  /** Tiền của một số buổi, đã tính giảm giá 10%. */
  public long amountOf(Student s, int sessions) {
    long price = tenants.findById(s.getTenantId()).orElseThrow().getPricePerSession();
    return amount(price, s.isDiscount(), sessions);
  }

  public static long amount(long price, boolean discount, int sessions) {
    return Math.round(sessions * price * (discount ? 0.9 : 1.0));
  }

  public Balance balance(Student s, String month) {
    return balances(s.getTenantId(), List.of(s), month).get(s.getId());
  }

  public Map<UUID, Balance> balances(UUID tenantId, List<Student> list, String month) {
    long price = tenants.findById(tenantId).orElseThrow().getPricePerSession();
    YearMonth ym = YearMonth.parse(month);
    Map<UUID, int[]> acc = new HashMap<>(); // buổi, vắng, đã thu (buổi), đã thu (tiền), đã báo
    list.forEach(s -> acc.put(s.getId(), new int[5]));
    Map<UUID, Long> money = new HashMap<>();
    jdbc.sql("select student_id, count(*), count(*) filter (where not present) from attendance where tenant_id = ? and day between ? and ? group by student_id")
        .params(tenantId, ym.atDay(1), ym.atEndOfMonth())
        .query(rs -> {
          int[] a = acc.get(rs.getObject(1, UUID.class));
          if (a != null) { a[0] += rs.getInt(2); a[1] += rs.getInt(3); }
        });
    jdbc.sql("select student_id, sum(sessions), sum(absent) from session_adjustments where tenant_id = ? and month = ? group by student_id")
        .params(tenantId, month)
        .query(rs -> {
          int[] a = acc.get(rs.getObject(1, UUID.class));
          if (a != null) { a[0] += rs.getInt(2); a[1] += rs.getInt(3); }
        });
    jdbc.sql("select student_id, sum(sessions), sum(amount) from receipts where tenant_id = ? and month = ? and cancelled_at is null group by student_id")
        .params(tenantId, month)
        .query(rs -> {
          UUID id = rs.getObject(1, UUID.class);
          int[] a = acc.get(id);
          if (a != null) { a[2] = rs.getInt(2); money.put(id, rs.getLong(3)); }
        });
    jdbc.sql("select student_id, sessions from payment_reports where tenant_id = ? and month = ?")
        .params(tenantId, month)
        .query(rs -> {
          int[] a = acc.get(rs.getObject(1, UUID.class));
          if (a != null) a[4] = rs.getInt(2);
        });
    Map<UUID, Balance> out = new HashMap<>();
    for (Student s : list) {
      int[] a = acc.get(s.getId());
      long due = amount(price, s.isDiscount(), Math.max(0, a[0] - a[2]));
      long paid = money.getOrDefault(s.getId(), 0L);
      out.put(s.getId(), new Balance(a[0], a[1], a[2], a[4], paid + due, paid, due));
    }
    return out;
  }

  /**
   * Ghi một phiếu thu. Khóa dòng học sinh để hai lần thu cùng lúc không thu trùng. Trả về null nếu
   * không còn gì để thu.
   */
  @Transactional
  public Receipt collect(Student s, String month, Integer sessions, PaymentMethod method, UUID by, UUID orderId) {
    lock(s.getId());
    Balance b = balance(s, month);
    int count = sessions != null ? sessions : (b.reportedSessions() > 0 ? b.reportedSessions() : b.unpaidSessions());
    count = Math.min(count, b.unpaidSessions());
    if (count <= 0) return null;
    Receipt r = new Receipt();
    r.setTenantId(s.getTenantId());
    r.setStudentId(s.getId());
    r.setMonth(month);
    r.setSessions(count);
    r.setAmount(amountOf(s, count));
    r.setMethod(method);
    r.setCreatedBy(by);
    r.setPaymentOrderId(orderId);
    receipts.save(r);
    jdbc.sql("delete from payment_reports where student_id = ? and month = ?").params(s.getId(), month).update();
    return r;
  }

  public void lock(UUID studentId) {
    jdbc.sql("select id from students where id = ? for update").params(studentId).query(UUID.class).single();
  }
}

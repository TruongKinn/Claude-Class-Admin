package vn.truongkinn.classadmin.learning;

import java.time.YearMonth;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.truongkinn.classadmin.common.Outbox;
import vn.truongkinn.classadmin.domain.Student;
import vn.truongkinn.classadmin.repo.MarkRepository;
import vn.truongkinn.classadmin.school.Months;
import vn.truongkinn.classadmin.security.Access;
import vn.truongkinn.classadmin.security.CurrentUser;

@Service
public class MarkService {
  public record MarkView(UUID studentId, int score) {}

  private final MarkRepository marks;
  private final JdbcClient jdbc;
  private final Access access;
  private final CurrentUser me;
  private final Outbox outbox;

  public MarkService(
      MarkRepository marks, JdbcClient jdbc, Access access, CurrentUser me, Outbox outbox) {
    this.marks = marks;
    this.jdbc = jdbc;
    this.access = access;
    this.me = me;
    this.outbox = outbox;
  }

  @Transactional(readOnly = true)
  public List<MarkView> list(String month) {
    var visible = access.visibleStudents().stream().map(Student::getId).collect(Collectors.toSet());
    return marks.findByTenantIdAndMonth(me.tenantId(), month(month)).stream()
        .filter(m -> visible.contains(m.getStudentId()))
        .map(m -> new MarkView(m.getStudentId(), m.getScore()))
        .toList();
  }

  @Transactional
  public void set(UUID studentId, int score, String month) {
    Student s = access.requireStudent(studentId);
    String m = month(month);
    jdbc.sql(
            "insert into marks(id, tenant_id, student_id, month, score) values (?, ?, ?, ?, ?) "
                + "on conflict (student_id, month) do update set score = excluded.score")
        .params(UUID.randomUUID(), me.tenantId(), s.getId(), m, score)
        .update();
    var ym = YearMonth.parse(m);
    outbox.notice(
        me.tenantId(),
        s.getId(),
        null,
        "Điểm kiểm tra tháng " + ym.getMonthValue() + "/" + ym.getYear() + ": " + score + ".");
  }

  /** Bỏ trống = tháng này (giờ VN). Định dạng đã kiểm ở controller. */
  private static String month(String month) {
    return month == null || month.isBlank() ? Months.current() : month;
  }
}

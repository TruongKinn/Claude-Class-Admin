package vn.truongkinn.classadmin.learning;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.truongkinn.classadmin.common.ApiException;
import vn.truongkinn.classadmin.common.Outbox;
import vn.truongkinn.classadmin.domain.LeaveRequest;
import vn.truongkinn.classadmin.domain.LeaveStatus;
import vn.truongkinn.classadmin.domain.Student;
import vn.truongkinn.classadmin.repo.LeaveRequestRepository;
import vn.truongkinn.classadmin.school.FeeService;
import vn.truongkinn.classadmin.school.Months;
import vn.truongkinn.classadmin.security.Access;
import vn.truongkinn.classadmin.security.CurrentUser;

@Service
public class LeaveService {
  public record LeaveView(
      UUID id, UUID studentId, String studentName, LocalDate date, String reason, LeaveStatus status) {}

  private final LeaveRequestRepository leaves;
  private final FeeService fees;
  private final JdbcClient jdbc;
  private final Access access;
  private final CurrentUser me;
  private final Outbox outbox;

  public LeaveService(
      LeaveRequestRepository leaves,
      FeeService fees,
      JdbcClient jdbc,
      Access access,
      CurrentUser me,
      Outbox outbox) {
    this.leaves = leaves;
    this.fees = fees;
    this.jdbc = jdbc;
    this.access = access;
    this.me = me;
    this.outbox = outbox;
  }

  @Transactional(readOnly = true)
  public List<LeaveView> list() {
    var names =
        access.visibleStudents().stream().collect(Collectors.toMap(Student::getId, Student::getName));
    return leaves.findByTenantIdOrderByCreatedAtDesc(me.tenantId()).stream()
        .filter(l -> names.containsKey(l.getStudentId()))
        .map(l -> view(l, names.get(l.getStudentId())))
        .toList();
  }

  @Transactional
  public LeaveView create(UUID studentId, LocalDate date, String reason) {
    Student s = access.requireStudent(studentId);
    LocalDate today = Months.today();
    if (date.isBefore(today.minusDays(30)) || date.isAfter(today.plusYears(1))) {
      throw ApiException.bad("Ngày nghỉ không hợp lệ.");
    }
    fees.lock(s.getId()); // hai lần bấm cùng lúc không tạo hai đơn
    long pending =
        jdbc.sql("select count(*) from leave_requests where student_id = ? and day = ? and status = 'PENDING'")
            .params(s.getId(), date)
            .query(Long.class)
            .single();
    if (pending > 0) throw ApiException.conflict("Đã có đơn chờ duyệt cho ngày này.");
    LeaveRequest l = new LeaveRequest();
    l.setTenantId(me.tenantId());
    l.setStudentId(s.getId());
    l.setDay(date);
    l.setReason(reason.strip());
    leaves.save(l);
    return view(l, s.getName());
  }

  @Transactional
  public void decide(UUID id, boolean approve) {
    LeaveRequest l =
        leaves.findByIdAndTenantId(id, me.tenantId()).orElseThrow(ApiException::notFound);
    Student s = access.requireStudent(l.getStudentId());
    int rows =
        jdbc.sql("update leave_requests set status = ? where id = ? and tenant_id = ? and status = 'PENDING'")
            .params((approve ? LeaveStatus.APPROVED : LeaveStatus.REJECTED).name(), id, l.getTenantId())
            .update();
    if (rows == 0) throw ApiException.conflict("Đơn này đã được xử lý.");
    outbox.notice(
        l.getTenantId(),
        s.getId(),
        null,
        "Đơn xin nghỉ ngày "
            + l.getDay().format(DateTimeFormatter.ofPattern("dd/MM"))
            + (approve ? ": đã duyệt." : ": từ chối."));
  }

  private static LeaveView view(LeaveRequest l, String name) {
    return new LeaveView(l.getId(), l.getStudentId(), name, l.getDay(), l.getReason(), l.getStatus());
  }
}

package vn.truongkinn.classadmin.school;

import java.time.Instant;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.truongkinn.classadmin.common.Audit;
import vn.truongkinn.classadmin.domain.Role;
import vn.truongkinn.classadmin.domain.Student;
import vn.truongkinn.classadmin.repo.StudentRepository;
import vn.truongkinn.classadmin.security.Access;
import vn.truongkinn.classadmin.security.CurrentUser;

@Service
@Transactional
public class StudentService {
  public record StudentView(
      UUID id,
      String name,
      UUID classId,
      String note,
      boolean discount,
      Boolean present,
      int sessions,
      int missed,
      int paidSessions,
      int reportedSessions,
      long fee,
      long paid,
      long due,
      String status) {}

  private final StudentRepository students;
  private final Access access;
  private final CurrentUser me;
  private final FeeService fees;
  private final JdbcClient jdbc;
  private final Audit audit;

  public StudentService(
      StudentRepository students, Access access, CurrentUser me, FeeService fees, JdbcClient jdbc, Audit audit) {
    this.students = students;
    this.access = access;
    this.me = me;
    this.fees = fees;
    this.jdbc = jdbc;
    this.audit = audit;
  }

  @Transactional(readOnly = true)
  public List<StudentView> list(UUID classId) {
    if (classId != null) access.requireClass(classId);
    return views(access.visibleStudents().stream()
        .filter(s -> classId == null || classId.equals(s.getClassId()))
        .sorted(Comparator.comparing(Student::getName))
        .toList());
  }

  @Transactional(readOnly = true)
  public StudentView get(UUID id) {
    return view(access.requireStudent(id));
  }

  public StudentView create(UUID classId, String name) {
    access.requireClass(classId);
    Student s = new Student();
    s.setTenantId(me.tenantId());
    s.setClassId(classId);
    s.setName(name.strip());
    students.saveAndFlush(s);
    return view(s);
  }

  /** Xóa mềm: giữ lại phiếu thu và lịch sử điểm danh. */
  public void remove(UUID id) {
    Student s = access.requireStudent(id);
    s.setRemovedAt(Instant.now());
    audit.log(s.getTenantId(), me.id(), "student.remove", id.toString());
  }

  public void note(UUID id, String note) {
    access.requireStudent(id).setNote(note);
  }

  public StudentView toggleDiscount(UUID id) {
    Student s = access.requireStudent(id);
    s.setDiscount(!s.isDiscount());
    students.saveAndFlush(s);
    audit.log(s.getTenantId(), me.id(), "student.discount." + (s.isDiscount() ? "on" : "off"), id.toString());
    return view(s);
  }

  private StudentView view(Student s) {
    return views(List.of(s)).get(0);
  }

  private List<StudentView> views(List<Student> list) {
    if (list.isEmpty()) return List.of();
    UUID tenant = me.tenantId();
    Map<UUID, FeeService.Balance> balances = fees.balances(tenant, list, Months.current());
    Map<UUID, Boolean> last = lastPresence(jdbc, tenant);
    boolean hideMoney = me.role() == Role.TEACHER;
    return list.stream()
        .map(s -> {
          var b = balances.get(s.getId());
          return new StudentView(
              s.getId(),
              s.getName(),
              s.getClassId(),
              s.getNote(),
              s.isDiscount(),
              last.get(s.getId()),
              b.sessions(),
              b.absent(),
              b.paidSessions(),
              b.reportedSessions(),
              hideMoney ? 0 : b.fee(),
              hideMoney ? 0 : b.paid(),
              hideMoney ? 0 : b.due(),
              b.status());
        })
        .toList();
  }

  /** Có mặt hay không ở buổi điểm danh gần nhất của từng học sinh. */
  static Map<UUID, Boolean> lastPresence(JdbcClient jdbc, UUID tenantId) {
    Map<UUID, Boolean> out = new HashMap<>();
    jdbc.sql("select distinct on (student_id) student_id, present from attendance where tenant_id = ? order by student_id, day desc")
        .params(tenantId)
        .query(rs -> {
          out.put(rs.getObject(1, UUID.class), rs.getBoolean(2));
        });
    return out;
  }
}

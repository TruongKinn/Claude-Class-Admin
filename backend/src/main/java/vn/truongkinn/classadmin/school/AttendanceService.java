package vn.truongkinn.classadmin.school;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.truongkinn.classadmin.common.ApiException;
import vn.truongkinn.classadmin.common.Audit;
import vn.truongkinn.classadmin.common.Outbox;
import vn.truongkinn.classadmin.domain.ClassRoom;
import vn.truongkinn.classadmin.domain.Student;
import vn.truongkinn.classadmin.repo.StudentRepository;
import vn.truongkinn.classadmin.security.Access;
import vn.truongkinn.classadmin.security.CurrentUser;

/** Mỗi học sinh một dòng cho một ngày, nên lưu lại trong ngày chỉ thay kết quả, không cộng buổi. */
@Service
@Transactional
public class AttendanceService {
  public record Entry(UUID studentId, boolean present) {}

  public record Sheet(LocalDate date, boolean saved, List<Entry> records) {}

  private final Access access;
  private final CurrentUser me;
  private final StudentRepository students;
  private final JdbcClient jdbc;
  private final Outbox outbox;
  private final Audit audit;

  public AttendanceService(
      Access access, CurrentUser me, StudentRepository students, JdbcClient jdbc, Outbox outbox, Audit audit) {
    this.access = access;
    this.me = me;
    this.students = students;
    this.jdbc = jdbc;
    this.outbox = outbox;
    this.audit = audit;
  }

  @Transactional(readOnly = true)
  public Sheet sheet(UUID classId, LocalDate date) {
    ClassRoom c = access.requireClass(classId);
    LocalDate day = date == null ? Months.today() : date;
    Map<UUID, Boolean> saved = saved(c, day);
    List<Entry> records =
        roster(c).stream().map(s -> new Entry(s.getId(), saved.getOrDefault(s.getId(), true))).toList();
    return new Sheet(day, !saved.isEmpty(), records);
  }

  public void save(UUID classId, LocalDate date, List<UUID> absentIds) {
    ClassRoom c = access.requireClass(classId);
    LocalDate today = Months.today();
    LocalDate day = date == null ? today : date;
    if (day.isAfter(today)) throw ApiException.bad("Không điểm danh cho ngày trong tương lai.");
    // Khóa lớp: hai người lưu cùng lúc không báo phụ huynh hai lần.
    jdbc.sql("select id from classes where id = ? for update").params(classId).query(UUID.class).single();
    List<Student> roster = roster(c);
    Set<UUID> absent = new HashSet<>(absentIds);
    if (!roster.stream().map(Student::getId).toList().containsAll(absent)) throw ApiException.notFound();
    Map<UUID, Boolean> before = saved(c, day);
    String label = day.format(DateTimeFormatter.ofPattern("dd/MM/yyyy"));
    for (Student s : roster) {
      boolean present = !absent.contains(s.getId());
      jdbc.sql(
              "insert into attendance(id, tenant_id, student_id, class_id, day, present) values (?, ?, ?, ?, ?, ?)"
                  + " on conflict (student_id, day) do update set present = excluded.present")
          .params(UUID.randomUUID(), c.getTenantId(), s.getId(), classId, day, present)
          .update();
      if (!before.containsKey(s.getId())) {
        outbox.notice(
            c.getTenantId(),
            s.getId(),
            null,
            s.getName() + (present ? " có mặt" : " vắng") + " buổi học ngày " + label + ".");
      }
    }
    // Điểm danh làm thay đổi học phí nên ghi nhật ký.
    audit.log(c.getTenantId(), me.id(), "attendance.save", classId + " " + day);
  }

  private List<Student> roster(ClassRoom c) {
    return students.findByTenantIdAndClassIdAndRemovedAtIsNull(c.getTenantId(), c.getId()).stream()
        .sorted(java.util.Comparator.comparing(Student::getName))
        .toList();
  }

  private Map<UUID, Boolean> saved(ClassRoom c, LocalDate day) {
    Map<UUID, Boolean> out = new HashMap<>();
    jdbc.sql("select student_id, present from attendance where tenant_id = ? and class_id = ? and day = ?")
        .params(c.getTenantId(), c.getId(), day)
        .query(rs -> {
          out.put(rs.getObject(1, UUID.class), rs.getBoolean(2));
        });
    return out;
  }
}

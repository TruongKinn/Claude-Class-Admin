package vn.truongkinn.classadmin.learning;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.truongkinn.classadmin.domain.ClassRoom;
import vn.truongkinn.classadmin.domain.Role;
import vn.truongkinn.classadmin.domain.Student;
import vn.truongkinn.classadmin.security.Access;
import vn.truongkinn.classadmin.security.CurrentUser;

@Service
public class NoticeService {
  public record NoticeView(UUID id, String body, Instant createdAt) {}

  private final JdbcClient jdbc;
  private final Access access;
  private final CurrentUser me;

  public NoticeService(JdbcClient jdbc, Access access, CurrentUser me) {
    this.jdbc = jdbc;
    this.access = access;
    this.me = me;
  }

  /**
   * Chủ lớp thấy hết. Giáo viên chỉ thấy thông báo chung và của lớp mình (thông báo riêng từng học
   * sinh có thể chứa tiền học phí). Phụ huynh, học sinh thấy thêm thông báo riêng cho con/mình.
   */
  @Transactional(readOnly = true)
  public List<NoticeView> list() {
    Role role = me.role();
    boolean owner = role == Role.OWNER;
    List<UUID> none = List.of(new UUID(0, 0)); // tránh "in ()" rỗng
    List<UUID> classes = owner ? none : access.visibleClasses().stream().map(ClassRoom::getId).toList();
    List<UUID> students =
        role == Role.PARENT || role == Role.STUDENT
            ? access.visibleStudents().stream().map(Student::getId).toList()
            : none;
    return jdbc.sql(
            "select id, body, created_at from notices where tenant_id = :tenant and (:owner "
                + "or (student_id is null and (class_id is null or class_id in (:classes))) "
                + "or student_id in (:students)) order by created_at desc limit 100")
        .param("tenant", me.tenantId())
        .param("owner", owner)
        .param("classes", classes.isEmpty() ? none : classes)
        .param("students", students.isEmpty() ? none : students)
        .query(
            (rs, n) ->
                new NoticeView(
                    rs.getObject(1, UUID.class), rs.getString(2), rs.getObject(3, java.time.OffsetDateTime.class).toInstant()))
        .list();
  }
}

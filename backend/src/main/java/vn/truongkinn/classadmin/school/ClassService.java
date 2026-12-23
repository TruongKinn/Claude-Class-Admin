package vn.truongkinn.classadmin.school;

import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.truongkinn.classadmin.common.ApiException;
import vn.truongkinn.classadmin.common.Audit;
import vn.truongkinn.classadmin.domain.ClassRoom;
import vn.truongkinn.classadmin.domain.Staff;
import vn.truongkinn.classadmin.repo.ClassRoomRepository;
import vn.truongkinn.classadmin.repo.StaffRepository;
import vn.truongkinn.classadmin.security.Access;
import vn.truongkinn.classadmin.security.CurrentUser;

@Service
@Transactional
public class ClassService {
  static final int FREE_CLASS_LIMIT = 2;
  private static final List<String> WEEKDAYS = List.of("T2", "T3", "T4", "T5", "T6", "T7", "CN");

  public record ClassView(
      UUID id, String name, List<String> days, String time, UUID teacherId, String teacherName, long studentCount) {}

  private final ClassRoomRepository classes;
  private final StaffRepository staff;
  private final Access access;
  private final CurrentUser me;
  private final JdbcClient jdbc;
  private final Audit audit;

  public ClassService(
      ClassRoomRepository classes, StaffRepository staff, Access access, CurrentUser me, JdbcClient jdbc, Audit audit) {
    this.classes = classes;
    this.staff = staff;
    this.access = access;
    this.me = me;
    this.jdbc = jdbc;
    this.audit = audit;
  }

  @Transactional(readOnly = true)
  public List<ClassView> list() {
    return views(access.visibleClasses());
  }

  public ClassView create(String name, List<String> days, String time, UUID teacherId) {
    UUID tenant = me.tenantId();
    // Khóa trung tâm để hai yêu cầu cùng lúc không vượt giới hạn gói Free.
    jdbc.sql("select id from tenants where id = ? for update").params(tenant).query(UUID.class).single();
    if (!access.isPro() && classes.countByTenantId(tenant) >= FREE_CLASS_LIMIT) {
      throw new ApiException(
          HttpStatus.PAYMENT_REQUIRED, "pro_required", "Gói Free chỉ tạo được 2 lớp. Nâng cấp Pro để thêm lớp.");
    }
    ClassRoom c = new ClassRoom();
    c.setTenantId(tenant);
    apply(c, name, days, time, teacherId);
    classes.save(c);
    return views(List.of(c)).get(0);
  }

  public ClassView update(UUID id, String name, List<String> days, String time, UUID teacherId) {
    ClassRoom c = access.requireClass(id);
    apply(c, name, days, time, teacherId);
    classes.save(c);
    return views(List.of(c)).get(0);
  }

  public void delete(UUID id) {
    ClassRoom c = access.requireClass(id);
    UUID tenant = c.getTenantId();
    // Khóa lớp để không ai thêm học sinh giữa lúc kiểm và lúc xóa.
    jdbc.sql("select id from classes where id = ? for update").params(id).query(UUID.class).single();
    if (count("select count(*) from students where tenant_id = ? and class_id = ? and removed_at is null", tenant, id) > 0) {
      throw ApiException.conflict("Lớp còn học sinh, chưa xóa được.");
    }
    if (count("select count(*) from students where tenant_id = ? and class_id = ?", tenant, id) > 0) {
      throw ApiException.conflict("Lớp đã có lịch sử học sinh và học phí nên chưa xóa được.");
    }
    // Lớp chưa từng có học sinh: dọn lịch, bài tập, thông báo của lớp.
    for (String table : List.of("slots", "homeworks", "notices")) {
      jdbc.sql("delete from " + table + " where tenant_id = ? and class_id = ?").params(tenant, id).update();
    }
    jdbc.sql("delete from classes where tenant_id = ? and id = ?").params(tenant, id).update();
    audit.log(tenant, me.id(), "class.delete", id.toString());
  }

  private long count(String sql, Object... params) {
    return jdbc.sql(sql).params(params).query(Long.class).single();
  }

  private void apply(ClassRoom c, String name, List<String> days, String time, UUID teacherId) {
    if (!WEEKDAYS.containsAll(days)) throw ApiException.bad("Thứ trong tuần không hợp lệ.");
    if (teacherId != null) {
      staff.findByIdAndTenantId(teacherId, me.tenantId()).orElseThrow(ApiException::notFound);
    }
    c.setName(name.strip());
    c.setDays(String.join(",", days.stream().distinct().sorted(Comparator.comparingInt(WEEKDAYS::indexOf)).toList()));
    c.setStartTime(time);
    c.setTeacherId(teacherId);
  }

  private List<ClassView> views(List<ClassRoom> list) {
    UUID tenant = me.tenantId();
    Map<UUID, String> teachers = new HashMap<>();
    for (Staff s : staff.findByTenantId(tenant)) teachers.put(s.getId(), s.getName());
    Map<UUID, Long> counts = new HashMap<>();
    jdbc.sql("select class_id, count(*) from students where tenant_id = ? and removed_at is null group by class_id")
        .params(tenant)
        .query(rs -> {
          counts.put(rs.getObject(1, UUID.class), rs.getLong(2));
        });
    return list.stream()
        .sorted(Comparator.comparing(ClassRoom::getName))
        .map(c -> new ClassView(
            c.getId(),
            c.getName(),
            List.of(c.getDays().split(",")),
            c.getStartTime(),
            c.getTeacherId(),
            teachers.get(c.getTeacherId()),
            counts.getOrDefault(c.getId(), 0L)))
        .toList();
  }
}

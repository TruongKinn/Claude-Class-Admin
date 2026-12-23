package vn.truongkinn.classadmin.security;

import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Component;
import vn.truongkinn.classadmin.common.ApiException;
import vn.truongkinn.classadmin.domain.ClassRoom;
import vn.truongkinn.classadmin.domain.Role;
import vn.truongkinn.classadmin.domain.Staff;
import vn.truongkinn.classadmin.domain.Student;
import vn.truongkinn.classadmin.domain.Tenant;
import vn.truongkinn.classadmin.repo.ClassRoomRepository;
import vn.truongkinn.classadmin.repo.StaffRepository;
import vn.truongkinn.classadmin.repo.StudentRepository;
import vn.truongkinn.classadmin.repo.TenantRepository;

/**
 * Quy tắc sở hữu, dùng cho mọi phân hệ. Chủ lớp thấy cả trung tâm; giáo viên chỉ lớp mình dạy;
 * phụ huynh chỉ con mình; học sinh chỉ chính mình. Sai thì trả 404 để không lộ dữ liệu.
 */
@Component
public class Access {
  private final CurrentUser me;
  private final ClassRoomRepository classes;
  private final StudentRepository students;
  private final StaffRepository staff;
  private final TenantRepository tenants;

  public Access(
      CurrentUser me,
      ClassRoomRepository classes,
      StudentRepository students,
      StaffRepository staff,
      TenantRepository tenants) {
    this.me = me;
    this.classes = classes;
    this.students = students;
    this.staff = staff;
    this.tenants = tenants;
  }

  public Tenant tenant() {
    return tenants.findById(me.tenantId()).orElseThrow(ApiException::forbidden);
  }

  /** Gói Pro còn hạn (dùng thử hết hạn thì tính là Free). */
  public boolean isPro() {
    return isPro(tenant());
  }

  public static boolean isPro(Tenant t) {
    return t.getPlan() == vn.truongkinn.classadmin.domain.Plan.PRO
        && (t.getProUntil() == null || t.getProUntil().isAfter(java.time.Instant.now()));
  }

  public void requirePro() {
    if (!isPro()) throw ApiException.proRequired();
  }

  public List<ClassRoom> visibleClasses() {
    UUID tenant = me.tenantId();
    return switch (me.role()) {
      case OWNER -> classes.findByTenantId(tenant);
      case TEACHER ->
          staff
              .findByTenantIdAndUserId(tenant, me.id())
              .map(Staff::getId)
              .map(id -> classes.findByTenantIdAndTeacherId(tenant, id))
              .orElse(List.of());
      case PARENT, STUDENT -> {
        var ids = visibleStudents().stream().map(Student::getClassId).toList();
        yield classes.findByTenantId(tenant).stream().filter(c -> ids.contains(c.getId())).toList();
      }
      case ADMIN -> throw ApiException.forbidden();
    };
  }

  public List<Student> visibleStudents() {
    UUID tenant = me.tenantId();
    return switch (me.role()) {
      case OWNER -> students.findByTenantIdAndRemovedAtIsNull(tenant);
      case TEACHER -> {
        var ids = visibleClasses().stream().map(ClassRoom::getId).toList();
        yield students.findByTenantIdAndRemovedAtIsNull(tenant).stream()
            .filter(s -> ids.contains(s.getClassId()))
            .toList();
      }
      case PARENT -> students.findByTenantIdAndParentUserIdAndRemovedAtIsNull(tenant, me.id());
      case STUDENT ->
          students.findByTenantIdAndUserIdAndRemovedAtIsNull(tenant, me.id()).stream().toList();
      case ADMIN -> throw ApiException.forbidden();
    };
  }

  public ClassRoom requireClass(UUID classId) {
    return visibleClasses().stream()
        .filter(c -> c.getId().equals(classId))
        .findFirst()
        .orElseThrow(ApiException::notFound);
  }

  public Student requireStudent(UUID studentId) {
    Student s =
        students
            .findByIdAndTenantId(studentId, me.tenantId())
            .filter(x -> x.getRemovedAt() == null)
            .orElseThrow(ApiException::notFound);
    boolean allowed =
        switch (me.role()) {
          case OWNER -> true;
          case TEACHER ->
              visibleClasses().stream().anyMatch(c -> c.getId().equals(s.getClassId()));
          case PARENT -> me.id().equals(s.getParentUserId());
          case STUDENT -> me.id().equals(s.getUserId());
          case ADMIN -> false;
        };
    if (!allowed) throw ApiException.notFound();
    return s;
  }

  public boolean is(Role role) {
    return me.role() == role;
  }
}

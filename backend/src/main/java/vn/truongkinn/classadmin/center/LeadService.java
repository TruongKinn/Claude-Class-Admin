package vn.truongkinn.classadmin.center;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.truongkinn.classadmin.common.ApiException;
import vn.truongkinn.classadmin.common.Audit;
import vn.truongkinn.classadmin.domain.Lead;
import vn.truongkinn.classadmin.domain.Student;
import vn.truongkinn.classadmin.repo.ClassRoomRepository;
import vn.truongkinn.classadmin.repo.LeadRepository;
import vn.truongkinn.classadmin.repo.StudentRepository;
import vn.truongkinn.classadmin.security.Access;
import vn.truongkinn.classadmin.security.CurrentUser;

/** Tuyển sinh (Pro). Bước: 0 mới, 1 hẹn học thử, 2 đã học thử, 3 đã ghi danh. */
@Service
@Transactional
public class LeadService {
  public record Create(@NotBlank @Size(max = 120) String name, @NotBlank @Size(max = 200) String need) {}

  public record Advance(UUID classId) {}

  public record View(UUID id, String name, String need, int step) {
    static View of(Lead l) {
      return new View(l.getId(), l.getName(), l.getNeed(), l.getStep());
    }
  }

  private final LeadRepository leads;
  private final ClassRoomRepository classes;
  private final StudentRepository students;
  private final Access access;
  private final CurrentUser me;
  private final Audit audit;
  private final JdbcClient jdbc;

  public LeadService(
      LeadRepository leads,
      ClassRoomRepository classes,
      StudentRepository students,
      Access access,
      CurrentUser me,
      Audit audit,
      JdbcClient jdbc) {
    this.leads = leads;
    this.classes = classes;
    this.students = students;
    this.access = access;
    this.me = me;
    this.audit = audit;
    this.jdbc = jdbc;
  }

  @Transactional(readOnly = true)
  public List<View> list() {
    access.requirePro();
    return leads.findByTenantId(me.tenantId()).stream()
        .sorted(Comparator.comparing(Lead::getName))
        .map(View::of)
        .toList();
  }

  public View create(Create in) {
    access.requirePro();
    Lead l = new Lead();
    l.setTenantId(me.tenantId());
    l.setName(in.name().trim());
    l.setNeed(in.need().trim());
    return View.of(leads.save(l));
  }

  public View advance(UUID id, UUID classId) {
    access.requirePro();
    // Khóa dòng để bấm hai lần không tạo hai học sinh.
    jdbc.sql("select id from leads where id = ? and tenant_id = ? for update")
        .params(id, me.tenantId())
        .query(UUID.class)
        .optional()
        .orElseThrow(ApiException::notFound);
    Lead l = leads.findByIdAndTenantId(id, me.tenantId()).orElseThrow(ApiException::notFound);
    if (l.getStep() >= 3) throw ApiException.conflict("Khách này đã ghi danh.");
    if (l.getStep() == 2) {
      if (classId == null) throw ApiException.bad("Hãy chọn lớp để ghi danh.");
      classes.findByIdAndTenantId(classId, me.tenantId()).orElseThrow(ApiException::notFound);
      Student s = new Student();
      s.setTenantId(me.tenantId());
      s.setClassId(classId);
      s.setName(l.getName());
      students.save(s);
      audit.log(me.tenantId(), me.id(), "LEAD_ENROLL", s.getId().toString());
    }
    l.setStep(l.getStep() + 1);
    return View.of(l);
  }
}

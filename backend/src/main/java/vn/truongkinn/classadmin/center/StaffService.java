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
import vn.truongkinn.classadmin.domain.Staff;
import vn.truongkinn.classadmin.repo.StaffRepository;
import vn.truongkinn.classadmin.security.CurrentUser;

@Service
@Transactional
public class StaffService {
  public record Create(@NotBlank @Size(max = 120) String name, @Size(max = 120) String job) {}

  public record Update(
      @NotBlank @Size(max = 120) String name,
      @Size(max = 120) String job,
      @Size(max = 120) String level,
      @Size(max = 120) String major,
      @Size(max = 200) String unit) {}

  public record View(
      UUID id, String name, String job, String level, String major, String unit, UUID userId) {
    static View of(Staff s) {
      return new View(s.getId(), s.getName(), s.getJob(), s.getLevel(), s.getMajor(), s.getUnit(), s.getUserId());
    }
  }

  private final StaffRepository staff;
  private final CurrentUser me;
  private final Audit audit;
  private final JdbcClient jdbc;

  public StaffService(StaffRepository staff, CurrentUser me, Audit audit, JdbcClient jdbc) {
    this.staff = staff;
    this.me = me;
    this.audit = audit;
    this.jdbc = jdbc;
  }

  @Transactional(readOnly = true)
  public List<View> list() {
    return staff.findByTenantId(me.tenantId()).stream()
        .sorted(Comparator.comparing(Staff::getName))
        .map(View::of)
        .toList();
  }

  public View create(Create in) {
    Staff s = new Staff();
    s.setTenantId(me.tenantId());
    s.setName(in.name().trim());
    s.setJob(text(in.job()));
    return View.of(staff.save(s));
  }

  public View update(UUID id, Update in) {
    Staff s = require(id);
    s.setName(in.name().trim());
    s.setJob(text(in.job()));
    s.setLevel(text(in.level()));
    s.setMajor(text(in.major()));
    s.setUnit(text(in.unit()));
    return View.of(s);
  }

  public void delete(UUID id) {
    Staff s = require(id);
    // Xóa sẽ kéo theo bảng lương: giữ lại người đã được trả lương để thu chi không bị sai.
    long paid =
        jdbc.sql("select count(*) from payroll where tenant_id = ? and staff_id = ? and paid_at is not null")
            .params(me.tenantId(), id)
            .query(Long.class)
            .single();
    if (paid > 0) throw ApiException.conflict("Nhân sự đã có lương được trả, không xóa được.");
    staff.delete(s);
    audit.log(me.tenantId(), me.id(), "STAFF_DELETE", id.toString());
  }

  private Staff require(UUID id) {
    return staff.findByIdAndTenantId(id, me.tenantId()).orElseThrow(ApiException::notFound);
  }

  private static String text(String s) {
    return s == null ? "" : s.trim();
  }
}

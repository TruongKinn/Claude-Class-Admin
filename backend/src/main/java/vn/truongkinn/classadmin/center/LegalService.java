package vn.truongkinn.classadmin.center;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.truongkinn.classadmin.common.Audit;
import vn.truongkinn.classadmin.domain.ClassRoom;
import vn.truongkinn.classadmin.security.Access;
import vn.truongkinn.classadmin.security.CurrentUser;

@Service
@Transactional
public class LegalService {
  public record Profile(
      boolean registered,
      String address,
      String phone,
      String place,
      String mode,
      int minutes,
      String published,
      boolean report03Sent) {}

  public record Update(
      @NotNull @Size(max = 300) String address,
      @NotNull @Size(max = 30) String phone,
      @NotNull @Size(max = 300) String place,
      @NotNull @Size(max = 100) String mode,
      @NotNull @Min(1) @Max(600) Integer minutes) {}

  /** Dấu nội dung trang lúc đăng, client dùng để biết trang đã cũ chưa. */
  public record Publish(@NotBlank @Size(max = 20000) String signature) {}

  public record Report(@NotBlank @Size(max = 100) String relation) {}

  public record ClassTime(String name, List<String> days, String time) {}

  public record ReportView(boolean sent, String place, String mode, List<ClassTime> classes) {}

  private final JdbcClient jdbc;
  private final Access access;
  private final CurrentUser me;
  private final Audit audit;

  public LegalService(JdbcClient jdbc, Access access, CurrentUser me, Audit audit) {
    this.jdbc = jdbc;
    this.access = access;
    this.me = me;
    this.audit = audit;
  }

  public Profile get() {
    UUID tenant = ensure();
    return jdbc.sql("select registered, address, phone, place, mode, minutes, published, report03_sent from legal_profiles where tenant_id = ?")
        .params(tenant)
        .query((rs, n) -> new Profile(rs.getBoolean(1), rs.getString(2), rs.getString(3), rs.getString(4),
            rs.getString(5), rs.getInt(6), rs.getString(7), rs.getBoolean(8)))
        .single();
  }

  public Profile update(Update in) {
    jdbc.sql("update legal_profiles set address = ?, phone = ?, place = ?, mode = ?, minutes = ? where tenant_id = ?")
        .params(in.address().trim(), in.phone().trim(), in.place().trim(), in.mode().trim(), in.minutes(), ensure())
        .update();
    return get();
  }

  public void register() {
    UUID tenant = ensure();
    jdbc.sql("update legal_profiles set registered = true where tenant_id = ?").params(tenant).update();
    audit.log(tenant, me.id(), "LEGAL_REGISTER", "");
  }

  public void publish(String signature) {
    access.requirePro();
    UUID tenant = ensure();
    jdbc.sql("update legal_profiles set published = ? where tenant_id = ?").params(signature, tenant).update();
    audit.log(tenant, me.id(), "LEGAL_PUBLISH", "");
  }

  public void sendReport(String relation) {
    access.requirePro();
    UUID tenant = ensure();
    jdbc.sql("update legal_profiles set report03_sent = true where tenant_id = ?").params(tenant).update();
    // Schema chưa có cột lưu quan hệ nên giữ trong nhật ký.
    audit.log(tenant, me.id(), "LEGAL_REPORT03", relation.trim());
  }

  public ReportView report() {
    Profile p = get();
    var classes =
        access.visibleClasses().stream()
            .sorted(Comparator.comparing(ClassRoom::getName))
            .map(c -> new ClassTime(c.getName(), Arrays.asList(c.getDays().split(",")), c.getStartTime()))
            .toList();
    return new ReportView(p.report03Sent(), p.place(), p.mode(), classes);
  }

  /** Trung tâm mới có thể chưa có dòng hồ sơ. */
  private UUID ensure() {
    UUID tenant = me.tenantId();
    jdbc.sql("insert into legal_profiles(tenant_id) values (?) on conflict do nothing").params(tenant).update();
    return tenant;
  }
}

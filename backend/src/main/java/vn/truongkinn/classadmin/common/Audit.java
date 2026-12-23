package vn.truongkinn.classadmin.common;

import jakarta.servlet.http.HttpServletRequest;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

/** Nhật ký thao tác nhạy cảm: đăng nhập, tiền, phân quyền, xóa. Không ghi mật khẩu hay token. */
@Component
public class Audit {
  private final JdbcClient jdbc;

  public Audit(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  public void log(UUID tenantId, UUID userId, String action, String target) {
    String ip = null;
    if (RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes a) {
      HttpServletRequest req = a.getRequest();
      ip = req.getRemoteAddr();
    }
    jdbc.sql("insert into audit_log(tenant_id, user_id, action, target, ip) values (?, ?, ?, ?, ?)")
        .params(tenantId, userId, action, target, ip)
        .update();
  }
}

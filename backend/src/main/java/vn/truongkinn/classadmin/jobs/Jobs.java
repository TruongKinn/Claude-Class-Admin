package vn.truongkinn.classadmin.jobs;

import java.util.UUID;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;
import vn.truongkinn.classadmin.common.Outbox;
import vn.truongkinn.classadmin.identity.IdentitySync;
import vn.truongkinn.classadmin.school.FeeService;
import vn.truongkinn.classadmin.school.Months;

/** Danh sách job của hệ thống. Thêm job mới = thêm một bean Job. */
@Configuration
class Jobs {
  private record Simple(String name, String description, String defaultCron, boolean enabledByDefault,
      int maxAttempts, java.util.function.Supplier<String> body) implements Job {
    @Override
    public String run() {
      return body.get();
    }
  }

  @Bean
  Job identityPull(IdentitySync sync) {
    return new Simple("identity-pull", "Nhận thay đổi tài khoản từ Keycloak", "0 * * * * *", true, 3, sync::pull);
  }

  @Bean
  Job identityReconcile(IdentitySync sync) {
    return new Simple("identity-reconcile", "Đối soát toàn bộ tài khoản với Keycloak", "0 15 * * * *", true, 3, sync::reconcile);
  }

  @Bean
  Job paymentExpire(JdbcClient jdbc) {
    return new Simple("payment-expire", "Đóng đơn thanh toán quá hạn", "30 * * * * *", true, 3,
        () -> "Đóng " + jdbc.sql("update payment_orders set status = 'EXPIRED', version = version + 1"
            + " where status = 'PENDING' and expires_at < now()").update() + " đơn.");
  }

  @Bean
  Job outboxCleanup(JdbcClient jdbc) {
    return new Simple("outbox-cleanup", "Dọn sự kiện đã gửi và lịch sử job cũ", "0 30 2 * * *", true, 3,
        () -> "Xóa "
            + jdbc.sql("delete from outbox where sent_at < now() - interval '7 days'").update() + " sự kiện, "
            + jdbc.sql("delete from job_run where finished_at < now() - interval '30 days'").update() + " lượt chạy.");
  }

  /** Gửi tin cho phụ huynh nên mặc định tắt; chỉ trung tâm đang có Pro. */
  @Bean
  Job feeReminder(FeeReminder reminder) {
    // Chạy một lần duy nhất: thử lại có thể gửi trùng tin.
    return new Simple("fee-reminder", "Nhắc học phí còn thiếu (trung tâm Pro)", "0 0 9 25 * *", false, 1, reminder::send);
  }

  @org.springframework.stereotype.Component
  static class FeeReminder {
    private final JdbcClient jdbc;
    private final FeeService fees;
    private final Outbox outbox;
    private final vn.truongkinn.classadmin.repo.StudentRepository students;

    FeeReminder(JdbcClient jdbc, FeeService fees, Outbox outbox, vn.truongkinn.classadmin.repo.StudentRepository students) {
      this.jdbc = jdbc;
      this.fees = fees;
      this.outbox = outbox;
      this.students = students;
    }

    @Transactional
    public String send() {
      int count = 0;
      var tenants = jdbc.sql("select id from tenants where active and plan = 'PRO' and (pro_until is null or pro_until > now())")
          .query(UUID.class).list();
      for (UUID tenant : tenants) {
        var list = students.findByTenantId(tenant).stream().filter(s -> s.getRemovedAt() == null).toList();
        var balances = fees.balances(tenant, list, Months.current());
        for (var student : list) {
          var balance = balances.get(student.getId());
          if (balance != null && balance.due() > 0 && !"PENDING".equals(String.valueOf(balance.status()))) {
            outbox.notice(tenant, student.getId(), null,
                "Nhắc học phí tháng " + Months.current() + " của " + student.getName() + ".");
            count++;
          }
        }
      }
      return "Gửi " + count + " lời nhắc.";
    }
  }
}

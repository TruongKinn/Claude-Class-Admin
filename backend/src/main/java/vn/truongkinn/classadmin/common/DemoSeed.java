package vn.truongkinn.classadmin.common;

import java.time.LocalDate;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;
import vn.truongkinn.classadmin.identity.IdentitySync;
import vn.truongkinn.classadmin.school.Months;

/** Dữ liệu và tài khoản mẫu, CHỈ khi app.seed-demo=true (profile dev). */
@Component
@ConditionalOnProperty("app.seed-demo")
public class DemoSeed implements ApplicationRunner {
  private final JdbcClient jdbc;
  private final IdentitySync identity;
  private final TransactionTemplate tx;
  private final String password;

  public DemoSeed(JdbcClient jdbc, IdentitySync identity, TransactionTemplate tx,
      @Value("${DEMO_PASSWORD:Demo@12345}") String password) {
    this.jdbc = jdbc;
    this.identity = identity;
    this.tx = tx;
    this.password = password;
  }

  private UUID insert(String sql, Object... params) {
    UUID id = UUID.randomUUID();
    Object[] all = new Object[params.length + 1];
    all[0] = id;
    System.arraycopy(params, 0, all, 1, params.length);
    jdbc.sql(sql).params(all).update();
    return id;
  }

  private UUID user(UUID tenant, String username, String name, String role) {
    return insert("insert into users(id, tenant_id, username, full_name, role) values (?, ?, ?, ?, ?)",
        tenant, username, name, role);
  }

  @Override
  public void run(ApplicationArguments args) {
    tx.executeWithoutResult(s -> seed());
    provision();
  }

  /** Keycloak khởi động chậm hơn API nên thử lại một lúc; còn sót thì job đối soát lo tiếp. */
  private void provision() {
    for (int attempt = 1; attempt <= 40; attempt++) {
      try {
        jdbc.sql("select id from users where keycloak_id is null and active and username in"
                + " ('chulop', 'giaovien', 'phuhuynh', 'hocsinh', 'chulop2', 'admin')")
            .query(UUID.class).list()
            .forEach(id -> identity.adopt(id, password));
        return;
      } catch (RuntimeException e) {
        org.slf4j.LoggerFactory.getLogger(DemoSeed.class).info("Chờ Keycloak ({}): {}", attempt, e.getMessage());
        try {
          Thread.sleep(3000);
        } catch (InterruptedException interrupted) {
          Thread.currentThread().interrupt();
          return;
        }
      }
    }
  }

  private void seed() {
    if (jdbc.sql("select count(*) from users").query(Long.class).single() > 0) return;
    String month = Months.current();
    UUID t = insert("insert into tenants(id, name) values (?, ?)", "Trung tâm 1");
    UUID t2 = insert("insert into tenants(id, name) values (?, ?)", "Trung tâm 2");
    UUID owner = user(t, "chulop", "Chủ lớp", "OWNER");
    UUID teacherUser = user(t, "giaovien", "Giáo viên 1", "TEACHER");
    UUID parent = user(t, "phuhuynh", "Phụ huynh Bình", "PARENT");
    UUID pupil = user(t, "hocsinh", "Bình", "STUDENT");
    user(t2, "chulop2", "Chủ lớp 2", "OWNER");
    user(null, "admin", "Quản trị nền tảng", "ADMIN");

    UUID s1 = insert("insert into staff(id, tenant_id, user_id, name, job, level, major, unit) values (?, ?, ?, 'Giáo viên 1', 'Dạy Toán 9', 'Cử nhân', 'Sư phạm Toán', 'Trường THCS (ví dụ)')", t, teacherUser);
    UUID s2 = insert("insert into staff(id, tenant_id, name, job) values (?, ?, 'Giáo viên 2', 'Dạy Toán 8')", t);
    UUID a = insert("insert into classes(id, tenant_id, name, days, start_time, teacher_id) values (?, ?, 'Toán 9, Nhóm A', 'T2,T4,T6', '18:00', ?)", t, s1);
    UUID b = insert("insert into classes(id, tenant_id, name, days, start_time, teacher_id) values (?, ?, 'Toán 8, Nhóm B', 'T4,T7', '19:45', ?)", t, s2);

    String[] names = {"An", "Bình", "Chi", "Dũng", "Hà"};
    int[] sessions = {8, 8, 6, 8, 7};
    int[] absent = {0, 0, 2, 0, 1};
    UUID[] ids = new UUID[names.length];
    for (int i = 0; i < names.length; i++) {
      boolean binh = i == 1;
      ids[i] = insert("insert into students(id, tenant_id, class_id, user_id, parent_user_id, name, note) values (?, ?, ?, ?, ?, ?, ?)",
          t, i < 3 ? a : b, binh ? pupil : null, binh ? parent : null, names[i], binh ? "Cần luyện thêm hình học." : "");
      insert("insert into session_adjustments(id, tenant_id, student_id, month, sessions, absent) values (?, ?, ?, ?, ?, ?)", t, ids[i], month, sessions[i], absent[i]);
    }
    for (int i : new int[] {0, 3}) {
      insert("insert into receipts(id, tenant_id, student_id, month, sessions, amount, method, created_by) values (?, ?, ?, ?, 8, 1200000, 'CASH', ?)", t, ids[i], month, owner);
    }
    jdbc.sql("insert into payment_reports(student_id, month, tenant_id, sessions) values (?, ?, ?, 7)").params(ids[4], month, t).update();

    UUID hw = insert("insert into homeworks(id, tenant_id, class_id, title, due) values (?, ?, ?, 'Phương trình bậc hai', ?)", t, a, LocalDate.now(Months.ZONE).plusDays(3));
    insert("insert into submissions(id, tenant_id, homework_id, student_id, answer) values (?, ?, ?, ?, 'x = 2 hoặc x = 3')", t, hw, ids[0]);
    insert("insert into notices(id, tenant_id, body) values (?, ?, 'Lớp nghỉ lễ ngày 01/01.')", t);
    insert("insert into questions(id, tenant_id, body, level) values (?, ?, 'Giải phương trình x² − 5x + 6 = 0', 'EASY')", t);
    insert("insert into questions(id, tenant_id, body, level) values (?, ?, 'Chứng minh tứ giác nội tiếp', 'HARD')", t);
    insert("insert into exams(id, tenant_id, name, question_count) values (?, ?, 'Kiểm tra 15 phút', 1)", t);
    insert("insert into documents(id, tenant_id, name, shared) values (?, ?, 'Công thức hình học 9', true)", t);
    insert("insert into leads(id, tenant_id, name, need, step) values (?, ?, 'Khách 1', 'Toán 9', 0)", t);
    insert("insert into leads(id, tenant_id, name, need, step) values (?, ?, 'Khách 2', 'Toán 8', 1)", t);
    insert("insert into rooms(id, tenant_id, name, capacity) values (?, ?, 'Phòng 1', 12)", t);
    insert("insert into rooms(id, tenant_id, name, capacity) values (?, ?, 'Phòng 2', 15)", t);
    insert("insert into slots(id, tenant_id, class_id, day, start_time, room) values (?, ?, ?, 'T4', '18:00', 'Phòng 2')", t, a);
    insert("insert into slots(id, tenant_id, class_id, day, start_time, room) values (?, ?, ?, 'T4', '19:45', 'Phòng 1')", t, b);
    insert("insert into payroll(id, tenant_id, staff_id, month, sessions) values (?, ?, ?, ?, 12)", t, s1, month);
    insert("insert into payroll(id, tenant_id, staff_id, month, sessions) values (?, ?, ?, ?, 8)", t, s2, month);
    insert("insert into expenses(id, tenant_id, month, name, amount) values (?, ?, ?, 'Thuê mặt bằng', 5000000)", t, month);
    insert("insert into expenses(id, tenant_id, month, name, amount) values (?, ?, ?, 'Điện nước', 800000)", t, month);
    jdbc.sql("insert into legal_profiles(tenant_id) values (?)").params(t).update();
    jdbc.sql("insert into legal_profiles(tenant_id) values (?)").params(t2).update();
  }
}

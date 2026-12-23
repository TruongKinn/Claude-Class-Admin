package vn.truongkinn.classadmin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HexFormat;
import java.util.UUID;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.ResultActions;
import tools.jackson.databind.JsonNode;
import vn.truongkinn.classadmin.common.AppProperties;
import vn.truongkinn.classadmin.school.Months;

class PaymentTest extends IntegrationTest {
  @Autowired JdbcClient jdbc;
  @Autowired PasswordEncoder passwords;
  @Autowired AppProperties props;

  UUID tenant;
  UUID child;
  UUID otherChild;
  String owner;
  String teacher;
  String parent;

  /** Trung tâm riêng cho mỗi test: con mình học 4 buổi (600.000đ) và một bạn khác. */
  @BeforeEach
  void setUp() throws Exception {
    String tag = UUID.randomUUID().toString().substring(0, 8);
    String hash = passwords.encode("Demo@12345");
    tenant = UUID.randomUUID();
    jdbc.sql("insert into tenants(id, name) values (?, 'TT test')").params(tenant).update();
    user("o" + tag, "OWNER", hash);
    user("t" + tag, "TEACHER", hash);
    UUID parentId = user("p" + tag, "PARENT", hash);
    UUID cls = UUID.randomUUID();
    jdbc.sql("insert into classes(id, tenant_id, name, days, start_time) values (?, ?, 'Lớp', 'T2', '18:00')")
        .params(cls, tenant).update();
    child = student(cls, parentId);
    otherChild = student(cls, null);
    owner = token("o" + tag);
    teacher = token("t" + tag);
    parent = token("p" + tag);
  }

  private UUID user(String username, String role, String hash) {
    UUID id = UUID.randomUUID();
    jdbc.sql("insert into users(id, tenant_id, username, password_hash, full_name, role) values (?, ?, ?, ?, 'X', ?)")
        .params(id, tenant, username, hash, role).update();
    return id;
  }

  private UUID student(UUID cls, UUID parentId) {
    UUID id = UUID.randomUUID();
    jdbc.sql("insert into students(id, tenant_id, class_id, parent_user_id, name) values (?, ?, ?, ?, 'HS')")
        .params(id, tenant, cls, parentId).update();
    jdbc.sql("insert into session_adjustments(id, tenant_id, student_id, month, sessions) values (?, ?, ?, ?, 4)")
        .params(UUID.randomUUID(), tenant, id, Months.current()).update();
    return id;
  }

  private ResultActions tuition(String token, String key, UUID studentId) throws Exception {
    var req = post("/api/payments/tuition").header("Authorization", "Bearer " + token)
        .contentType(MediaType.APPLICATION_JSON).content("{\"studentId\":\"" + studentId + "\"}");
    if (key != null) req.header("Idempotency-Key", key);
    return mvc.perform(req);
  }

  private JsonNode body(ResultActions r) throws Exception {
    return read(r.andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8));
  }

  private JsonNode newTuition() throws Exception {
    return body(tuition(parent, UUID.randomUUID().toString(), child).andExpect(status().isCreated()));
  }

  private JsonNode newPlan() throws Exception {
    return body(mvc.perform(post("/api/payments/plan").header("Authorization", "Bearer " + owner)
            .header("Idempotency-Key", UUID.randomUUID().toString()))
        .andExpect(status().isCreated()));
  }

  private String sign(String payload) throws Exception {
    Mac mac = Mac.getInstance("HmacSHA256");
    mac.init(new SecretKeySpec(props.payment().webhookSecret().getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
    return HexFormat.of().formatHex(mac.doFinal(payload.getBytes(StandardCharsets.UTF_8)));
  }

  private static String event(JsonNode order, long amount) {
    return "{\"orderId\":\"" + order.get("id").asString() + "\",\"amount\":" + amount + ",\"success\":true}";
  }

  private ResultActions webhook(String payload, String signature) throws Exception {
    return mvc.perform(post("/api/payments/webhook/sandbox").header("X-Signature", signature)
        .contentType(MediaType.APPLICATION_JSON).content(payload));
  }

  private ResultActions complete(String token, JsonNode order) throws Exception {
    return mvc.perform(post("/api/payments/" + order.get("id").asString() + "/sandbox-complete")
        .header("Authorization", "Bearer " + token)
        .contentType(MediaType.APPLICATION_JSON).content("{\"success\":true}"));
  }

  private ResultActions view(String token, JsonNode order) throws Exception {
    return mvc.perform(get("/api/payments/" + order.get("id").asString()).header("Authorization", "Bearer " + token));
  }

  private long count(String sql, Object... params) {
    return jdbc.sql(sql).params(params).query(Long.class).single();
  }

  private long receipts() {
    return count("select count(*) from receipts where student_id = ?", child);
  }

  @Test
  void webhookKiemChuKySoTienVaKhongGhiTrung() throws Exception {
    JsonNode order = newTuition();
    assertThat(order.get("amount").asLong()).isEqualTo(600_000);
    assertThat(order.get("status").asString()).isEqualTo("PENDING");
    assertThat(order.get("payUrl").asString()).contains(order.get("id").asString());
    String ok = event(order, 600_000);

    webhook(ok, "00".repeat(32)).andExpect(status().isUnauthorized());
    webhook(ok, sign(ok + " ")).andExpect(status().isUnauthorized());
    String wrong = event(order, 1000);
    webhook(wrong, sign(wrong)).andExpect(status().isBadRequest());
    view(parent, order).andExpect(jsonPath("$.status").value("PENDING"));
    assertThat(receipts()).isZero();
    assertThat(count("select count(*) from audit_log where tenant_id = ? and action = 'payment.amount_mismatch'", tenant))
        .isOne();

    webhook(ok, sign(ok)).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("ok"));
    webhook(ok, sign(ok)).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("already_processed"));

    view(owner, order).andExpect(jsonPath("$.status").value("PAID")).andExpect(jsonPath("$.payUrl").isEmpty());
    assertThat(receipts()).isOne();
    assertThat(count("select amount from receipts where student_id = ? and method = 'GATEWAY'", child))
        .isEqualTo(600_000);
    assertThat(count("select count(*) from outbox where topic = 'classadmin.payments' and msg_key = ?",
            order.get("id").asString()))
        .isOne();
    assertThat(count("select count(*) from outbox where topic = 'classadmin.notices' and payload like ?", "%" + child + "%"))
        .isOne();
  }

  @Test
  void idempotency() throws Exception {
    tuition(parent, null, child).andExpect(status().isBadRequest());
    String key = UUID.randomUUID().toString();
    String first = body(tuition(parent, key, child)).get("id").asString();
    String again = body(tuition(parent, key, child).andExpect(status().isCreated())).get("id").asString();
    assertThat(again).isEqualTo(first);
    assertThat(count("select count(*) from payment_orders where tenant_id = ?", tenant)).isOne();
    // Cùng khóa nhưng yêu cầu khác loại.
    mvc.perform(post("/api/payments/plan").header("Authorization", "Bearer " + owner).header("Idempotency-Key", key))
        .andExpect(status().isCreated()); // khóa tính riêng theo người tạo
    jdbc.sql("update students set parent_user_id = (select parent_user_id from students where id = ?) where id = ?")
        .params(child, otherChild).update();
    tuition(parent, key, otherChild).andExpect(status().isConflict());
  }

  @Test
  void phanQuyen() throws Exception {
    tuition(parent, UUID.randomUUID().toString(), otherChild).andExpect(status().isNotFound());
    UUID foreign = jdbc.sql("select id from students where tenant_id <> ? limit 1").params(tenant).query(UUID.class).single();
    tuition(parent, UUID.randomUUID().toString(), foreign).andExpect(status().isNotFound());
    tuition(owner, UUID.randomUUID().toString(), child).andExpect(status().isForbidden());
    tuition(teacher, UUID.randomUUID().toString(), child).andExpect(status().isForbidden());
    mvc.perform(post("/api/payments/plan").header("Authorization", "Bearer " + parent)
            .header("Idempotency-Key", UUID.randomUUID().toString()))
        .andExpect(status().isForbidden());
    mvc.perform(get("/api/payments").header("Authorization", "Bearer " + parent)).andExpect(status().isForbidden());

    JsonNode order = newTuition();
    view(token("chulop2"), order).andExpect(status().isNotFound());
    view(teacher, order).andExpect(status().isForbidden());
    complete(owner, order).andExpect(status().isNotFound()); // không phải người tạo
    view(owner, order).andExpect(status().isOk()).andExpect(jsonPath("$.payUrl").isEmpty());
    view(parent, newPlan()).andExpect(status().isNotFound());
    mvc.perform(get("/api/payments").header("Authorization", "Bearer " + owner))
        .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(2));
  }

  @Test
  void donHetHan() throws Exception {
    JsonNode order = newTuition();
    jdbc.sql("update payment_orders set expires_at = now() - interval '1 minute' where id = ?")
        .params(UUID.fromString(order.get("id").asString())).update();
    view(parent, order).andExpect(jsonPath("$.status").value("EXPIRED")).andExpect(jsonPath("$.payUrl").isEmpty());
    complete(parent, order).andExpect(status().isConflict());
    assertThat(receipts()).isZero();
    // Cổng báo tiền đã về (đến muộn) thì vẫn ghi nhận.
    String late = event(order, 600_000);
    webhook(late, sign(late)).andExpect(status().isOk());
    assertThat(receipts()).isOne();
  }

  @Test
  void daThuTayThiGhiCanHoanTien() throws Exception {
    JsonNode order = newTuition();
    mvc.perform(post("/api/payments/" + order.get("id").asString() + "/sandbox-complete")
            .header("Authorization", "Bearer " + parent)
            .contentType(MediaType.APPLICATION_JSON).content("{}"))
        .andExpect(status().isBadRequest());
    jdbc.sql("insert into receipts(id, tenant_id, student_id, month, sessions, amount, method) values (?, ?, ?, ?, 4, 600000, 'CASH')")
        .params(UUID.randomUUID(), tenant, child, Months.current()).update();
    complete(parent, order).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("PAID"));
    complete(parent, order).andExpect(status().isOk());
    assertThat(receipts()).isOne();
    assertThat(count("select count(*) from audit_log where tenant_id = ? and action = 'payment.refund_needed' and target like '%amount=600000'", tenant))
        .isOne();
  }

  @Test
  void muaGoiProCongThemMotThang() throws Exception {
    JsonNode first = newPlan();
    assertThat(first.get("amount").asLong()).isEqualTo(500_000);
    complete(owner, first).andExpect(status().isOk());
    Instant one = proUntil();
    assertThat(one).isBetween(Instant.now().plus(27, ChronoUnit.DAYS), Instant.now().plus(32, ChronoUnit.DAYS));
    String second = event(newPlan(), 500_000);
    webhook(second, sign(second)).andExpect(status().isOk());
    webhook(second, sign(second)).andExpect(status().isOk());
    assertThat(proUntil()).isBetween(one.plus(27, ChronoUnit.DAYS), one.plus(32, ChronoUnit.DAYS));
  }

  private Instant proUntil() {
    return jdbc.sql("select pro_until from tenants where id = ? and plan = 'PRO'").params(tenant)
        .query((rs, n) -> rs.getTimestamp(1).toInstant()).single();
  }
}

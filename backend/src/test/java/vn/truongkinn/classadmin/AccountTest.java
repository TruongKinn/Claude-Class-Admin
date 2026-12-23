package vn.truongkinn.classadmin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;

class AccountTest extends IntegrationTest {
  @Autowired JdbcClient jdbc;

  private static final String PASSWORD = "Demo@12345";

  private static String unique(String prefix) {
    return prefix + UUID.randomUUID().toString().substring(0, 8);
  }

  private ResultActions call(MockHttpServletRequestBuilder req, String token, String body) throws Exception {
    if (token != null) req.header("Authorization", "Bearer " + token);
    if (body != null) req.contentType(MediaType.APPLICATION_JSON).content(body);
    return mvc.perform(req);
  }

  private JsonNode ok(ResultActions r) throws Exception {
    return read(r.andExpect(status().is2xxSuccessful()).andReturn().getResponse().getContentAsString());
  }

  private static String registerBody(String username, String password) {
    return "{\"centerName\":\"Trung tâm mới\",\"fullName\":\"Chủ mới\",\"username\":\"" + username
        + "\",\"password\":\"" + password + "\"}";
  }

  /** Trung tâm riêng cho từng test. */
  private JsonNode register() throws Exception {
    return ok(call(post("/api/auth/register"), null, registerBody(unique("chu."), PASSWORD))
        .andExpect(status().isCreated()));
  }

  private static String access(JsonNode tokens) {
    return tokens.get("accessToken").asString();
  }

  private static UUID tenantOf(JsonNode tokens) {
    return UUID.fromString(tokens.get("user").get("tenantId").asString());
  }

  private UUID newStaff(UUID tenant) {
    UUID id = UUID.randomUUID();
    jdbc.sql("insert into staff(id, tenant_id, name) values (?, ?, 'GV')").params(id, tenant).update();
    return id;
  }

  private UUID newStudent(UUID tenant) {
    UUID c = UUID.randomUUID();
    jdbc.sql("insert into classes(id, tenant_id, name, days, start_time) values (?, ?, 'Lớp', 'T2', '18:00')")
        .params(c, tenant).update();
    UUID s = UUID.randomUUID();
    jdbc.sql("insert into students(id, tenant_id, class_id, name) values (?, ?, ?, 'HS')").params(s, tenant, c).update();
    return s;
  }

  private static String userBody(String username, String role, String extra) {
    return "{\"username\":\"" + username + "\",\"password\":\"" + PASSWORD + "\",\"fullName\":\"Người dùng\",\"role\":\""
        + role + "\"" + extra + "}";
  }

  private ResultActions login(String username, String password) throws Exception {
    return call(post("/api/auth/login"), null,
        "{\"username\":\"" + username + "\",\"password\":\"" + password + "\"}");
  }

  private ResultActions refresh(JsonNode tokens) throws Exception {
    return call(post("/api/auth/refresh"), null,
        "{\"refreshToken\":\"" + tokens.get("refreshToken").asString() + "\"}");
  }

  @Test
  void dangKyTaoTrungTamVaChuLop() throws Exception {
    String name = unique("chu.");
    JsonNode r = ok(call(post("/api/auth/register"), null, registerBody(name, PASSWORD)));
    assertThat(r.get("user").get("role").asString()).isEqualTo("OWNER");
    call(get("/api/tenant"), access(r), null)
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.plan").value("FREE"))
        .andExpect(jsonPath("$.classLimit").value(2));
    call(post("/api/auth/register"), null, registerBody(name, PASSWORD)).andExpect(status().isConflict());
    call(post("/api/auth/register"), null, registerBody("Ten Sai!", PASSWORD)).andExpect(status().isBadRequest());
    call(post("/api/auth/register"), null, registerBody("abc", PASSWORD)).andExpect(status().isBadRequest());
    call(post("/api/auth/register"), null, registerBody(unique("chu."), "ngan")).andExpect(status().isBadRequest());
    // 40 ký tự nhưng hơn 72 byte: báo lỗi nhập liệu, không để lại trung tâm mồ côi.
    long before = jdbc.sql("select count(*) from tenants").query(Long.class).single();
    call(post("/api/auth/register"), null, registerBody(unique("chu."), "ậ".repeat(40))).andExpect(status().isBadRequest());
    assertThat(jdbc.sql("select count(*) from tenants").query(Long.class).single()).isEqualTo(before);
  }

  @Test
  void dungThuMotLanVaSuaThongTin() throws Exception {
    String owner = access(register());
    call(post("/api/tenant/trial"), owner, null)
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.pro").value(true))
        .andExpect(jsonPath("$.trialUsed").value(true));
    call(post("/api/tenant/trial"), owner, null).andExpect(status().isConflict());
    call(patch("/api/tenant"), owner, "{\"pricePerSession\":200000}")
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.pricePerSession").value(200000))
        .andExpect(jsonPath("$.name").value("Trung tâm mới"));
    call(patch("/api/tenant"), owner, "{\"pricePerSession\":-1}").andExpect(status().isBadRequest());
    call(patch("/api/tenant"), owner, "{\"name\":\"   \"}").andExpect(status().isBadRequest());
  }

  @Test
  void phanQuyen() throws Exception {
    for (String who : new String[] {"giaovien", "phuhuynh", "hocsinh"}) {
      String t = token(who);
      call(get("/api/tenant"), t, null).andExpect(status().isOk());
      call(get("/api/users"), t, null).andExpect(status().isForbidden());
      call(post("/api/users"), t, userBody(unique("x."), "PARENT", "")).andExpect(status().isForbidden());
      call(patch("/api/users/" + UUID.randomUUID()), t, "{\"active\":false}").andExpect(status().isForbidden());
      call(post("/api/tenant/trial"), t, null).andExpect(status().isForbidden());
      call(patch("/api/tenant"), t, "{\"name\":\"x\"}").andExpect(status().isForbidden());
      call(get("/api/admin/tenants"), t, null).andExpect(status().isForbidden());
    }
    String owner = token("chulop");
    call(get("/api/admin/tenants"), owner, null).andExpect(status().isForbidden());
    call(get("/api/admin/summary"), owner, null).andExpect(status().isForbidden());
    call(patch("/api/admin/tenants/" + UUID.randomUUID()), owner, "{\"plan\":\"PRO\"}").andExpect(status().isForbidden());
    call(get("/api/tenant"), token("admin"), null).andExpect(status().isForbidden());
    call(get("/api/users"), token("admin"), null).andExpect(status().isForbidden());
    call(get("/api/users"), null, null).andExpect(status().isUnauthorized());
  }

  @Test
  void chuLopTaoVaKhoaTaiKhoan() throws Exception {
    JsonNode reg = register();
    String owner = access(reg);
    UUID tenant = tenantOf(reg);
    UUID staff = newStaff(tenant);
    UUID student = newStudent(tenant);

    String teacher = unique("gv.");
    String body = userBody(teacher, "TEACHER", ",\"staffId\":\"" + staff + "\"");
    JsonNode created = ok(call(post("/api/users"), owner, body).andExpect(status().isCreated()));
    String id = created.get("id").asString();
    call(post("/api/users"), owner, userBody(unique("gv."), "TEACHER", ",\"staffId\":\"" + staff + "\""))
        .andExpect(status().isConflict());

    String ids = ",\"studentIds\":[\"" + student + "\"]";
    ok(call(post("/api/users"), owner, userBody(unique("ph."), "PARENT", ids)));
    ok(call(post("/api/users"), owner, userBody(unique("hs."), "STUDENT", ids)));
    String second = unique("ph.");
    call(post("/api/users"), owner, userBody(second, "PARENT", ids)).andExpect(status().isConflict());
    // Bị từ chối thì không để lại tài khoản rác.
    assertThat(jdbc.sql("select count(*) from users where username = ?").param(second).query(Long.class).single()).isZero();
    call(post("/api/users"), owner, userBody(unique("ph."), "PARENT", "")).andExpect(status().isBadRequest());
    call(post("/api/users"), owner, userBody(unique("o."), "OWNER", "")).andExpect(status().isBadRequest());
    call(post("/api/users"), owner, userBody(unique("a."), "ADMIN", "")).andExpect(status().isBadRequest());
    call(get("/api/users"), owner, null).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(4));

    JsonNode session = ok(login(teacher, PASSWORD));
    call(patch("/api/users/" + id), owner, "{\"active\":false}")
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.active").value(false));
    refresh(session).andExpect(status().isUnauthorized());
    login(teacher, PASSWORD).andExpect(status().isUnauthorized());
    call(patch("/api/users/" + id), owner, "{\"active\":true,\"password\":\"MatKhauMoi1\"}").andExpect(status().isOk());
    ok(login(teacher, "MatKhauMoi1"));

    // Chủ lớp không tự khóa mình qua đường này.
    call(patch("/api/users/" + reg.get("user").get("id").asString()), owner, "{\"active\":false}")
        .andExpect(status().isForbidden());
  }

  @Test
  void khongDungDuocDuLieuTrungTamKhac() throws Exception {
    JsonNode a = register();
    JsonNode b = register();
    String ownerB = access(b);
    UUID staffA = newStaff(tenantOf(a));
    UUID studentA = newStudent(tenantOf(a));
    call(post("/api/users"), ownerB, userBody(unique("gv."), "TEACHER", ",\"staffId\":\"" + staffA + "\""))
        .andExpect(status().isNotFound());
    call(post("/api/users"), ownerB, userBody(unique("ph."), "PARENT", ",\"studentIds\":[\"" + studentA + "\"]"))
        .andExpect(status().isNotFound());
    call(patch("/api/users/" + a.get("user").get("id").asString()), ownerB, "{\"password\":\"ChiemQuyen1\"}")
        .andExpect(status().isNotFound());
    call(get("/api/users"), ownerB, null).andExpect(jsonPath("$.length()").value(1));
  }

  @Test
  void quanTriNenTang() throws Exception {
    String admin = token("admin");
    String name = unique("chu.");
    JsonNode row = ok(call(post("/api/admin/tenants"), admin,
        "{\"name\":\"TT quản trị tạo\",\"ownerUsername\":\"" + name + "\",\"ownerPassword\":\"" + PASSWORD
            + "\",\"ownerName\":\"Chủ\"}").andExpect(status().isCreated()));
    String id = row.get("id").asString();
    assertThat(row.get("paid").asBoolean()).isFalse();
    JsonNode session = ok(login(name, PASSWORD));

    call(patch("/api/admin/tenants/" + id), admin, "{\"plan\":\"PRO\"}")
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.pro").value(true));
    call(patch("/api/admin/tenants/" + id), admin, "{\"plan\":\"VIP\"}").andExpect(status().isBadRequest());
    call(patch("/api/admin/tenants/" + UUID.randomUUID()), admin, "{\"active\":false}").andExpect(status().isNotFound());

    call(patch("/api/admin/tenants/" + id), admin, "{\"active\":false}")
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.active").value(false));
    refresh(session).andExpect(status().isUnauthorized());
    login(name, PASSWORD).andExpect(status().isUnauthorized());

    UUID creator = UUID.fromString(session.get("user").get("id").asString());
    long before = ok(call(get("/api/admin/summary"), admin, null)).get("monthlyRevenue").asLong();
    jdbc.sql("insert into payment_orders(id, tenant_id, kind, amount, status, provider, idempotency_key, created_by,"
            + " paid_at, expires_at) values (?, ?, 'PLAN', 500000, 'PAID', 'sandbox', ?, ?, now(), now())")
        .params(UUID.randomUUID(), UUID.fromString(id), unique("k"), creator)
        .update();
    JsonNode summary = ok(call(get("/api/admin/summary"), admin, null));
    assertThat(summary.get("monthlyRevenue").asLong()).isEqualTo(before + 500000);
    assertThat(summary.get("tenants").asLong()).isGreaterThan(summary.get("active").asLong());
    for (JsonNode t : ok(call(get("/api/admin/tenants"), admin, null))) {
      if (t.get("id").asString().equals(id)) assertThat(t.get("paid").asBoolean()).isTrue();
    }
  }

  @Nested
  @SpringBootTest(properties = "app.rate-limit.enabled=true")
  class DangKyBiGioiHan extends IntegrationTest {
    @Test
    void goiDonDapThi429() throws Exception {
      // IP riêng để không dùng chung xô với test khác.
      int limited = 0;
      for (int i = 0; i < 15; i++) {
        int code = mvc.perform(post("/api/auth/register")
                .with(r -> {
                  r.setRemoteAddr("10.20.30.40");
                  return r;
                })
                .contentType(MediaType.APPLICATION_JSON).content("{}"))
            .andReturn().getResponse().getStatus();
        if (code == 429) limited++;
      }
      assertThat(limited).isGreaterThanOrEqualTo(4);
    }
  }
}

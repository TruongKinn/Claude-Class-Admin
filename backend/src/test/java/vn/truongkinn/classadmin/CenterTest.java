package vn.truongkinn.classadmin;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import tools.jackson.databind.JsonNode;
import vn.truongkinn.classadmin.school.Months;

/** Mỗi test tạo trung tâm riêng. */
class CenterTest extends IntegrationTest {
  @Autowired JdbcClient jdbc;
  @Autowired PasswordEncoder passwords;

  UUID tenant, staffId, classId, studentId;
  String owner, teacher, parent, pupil;

  @BeforeEach
  void setUp() throws Exception {
    String k = UUID.randomUUID().toString().substring(0, 8);
    tenant = UUID.randomUUID();
    jdbc.sql("insert into tenants(id, name) values (?, ?)").params(tenant, "TT " + k).update();
    String hash = passwords.encode("Demo@12345");
    user("o" + k, "OWNER", hash);
    UUID t = user("t" + k, "TEACHER", hash);
    UUID p = user("p" + k, "PARENT", hash);
    UUID s = user("s" + k, "STUDENT", hash);
    staffId = UUID.randomUUID();
    jdbc.sql("insert into staff(id, tenant_id, user_id, name) values (?, ?, ?, 'GV')").params(staffId, tenant, t).update();
    classId = UUID.randomUUID();
    jdbc.sql("insert into classes(id, tenant_id, name, days, start_time, teacher_id) values (?, ?, 'Lop A', 'T2,T4', '18:00', ?)")
        .params(classId, tenant, staffId).update();
    studentId = UUID.randomUUID();
    jdbc.sql("insert into students(id, tenant_id, class_id, user_id, parent_user_id, name) values (?, ?, ?, ?, ?, 'HS')")
        .params(studentId, tenant, classId, s, p).update();
    owner = token("o" + k);
    teacher = token("t" + k);
    parent = token("p" + k);
    pupil = token("s" + k);
  }

  private UUID user(String name, String role, String hash) {
    UUID id = UUID.randomUUID();
    jdbc.sql("insert into users(id, tenant_id, username, password_hash, full_name, role) values (?, ?, ?, ?, ?, ?)")
        .params(id, tenant, name, hash, name, role).update();
    return id;
  }

  private void pro() {
    jdbc.sql("update tenants set plan = 'PRO' where id = ?").params(tenant).update();
  }

  private ResultActions call(String token, String method, String path, String body) throws Exception {
    var req = MockMvcRequestBuilders.request(HttpMethod.valueOf(method), "/api" + path)
        .header("Authorization", "Bearer " + token);
    if (body != null) req.contentType(MediaType.APPLICATION_JSON).content(body);
    return mvc.perform(req);
  }

  private JsonNode ok(String token, String method, String path, String body) throws Exception {
    var result = call(token, method, path, body).andReturn().getResponse();
    if (result.getStatus() >= 300) throw new AssertionError(path + " " + result.getStatus() + " " + result.getContentAsString());
    return result.getContentAsString().isEmpty() ? null : read(result.getContentAsString());
  }

  private long count(String sql, Object... params) {
    return jdbc.sql(sql).params(params).query(Long.class).single();
  }

  private String slot(String room) {
    return "{\"classId\":\"" + classId + "\",\"day\":\"T2\",\"time\":\"18:00\",\"room\":\"" + room + "\"}";
  }

  @Test
  void vaiSaiBiCam() throws Exception {
    pro();
    String[][] ownerOnly = {
      {"GET", "/staff"}, {"GET", "/leads"}, {"GET", "/rooms"}, {"GET", "/bills"}, {"POST", "/bills/send"},
      {"GET", "/payroll"}, {"GET", "/cashflow"}, {"GET", "/legal"}, {"POST", "/legal/register"},
      {"POST", "/payroll/" + UUID.randomUUID() + "/pay"}, {"POST", "/slots/" + UUID.randomUUID() + "/off"}
    };
    for (String token : new String[] {teacher, parent, pupil}) {
      for (String[] e : ownerOnly) call(token, e[0], e[1], null).andExpect(status().isForbidden());
      call(token, "POST", "/staff", "{\"name\":\"x\"}").andExpect(status().isForbidden());
      call(token, "POST", "/slots", slot("P1")).andExpect(status().isForbidden());
      call(token, "POST", "/expenses", "{\"name\":\"x\",\"amount\":1}").andExpect(status().isForbidden());
      call(token, "GET", "/slots", null).andExpect(status().isOk());
    }
    call(owner, "GET", "/legal/report03", null).andExpect(status().isForbidden());
    call(parent, "POST", "/legal/report03", "{\"relation\":\"x\"}").andExpect(status().isForbidden());
  }

  @Test
  void goiFreeBi402() throws Exception {
    call(owner, "GET", "/leads", null).andExpect(status().isPaymentRequired());
    call(owner, "POST", "/leads", "{\"name\":\"K\",\"need\":\"Toan\"}").andExpect(status().isPaymentRequired());
    call(owner, "GET", "/payroll", null).andExpect(status().isPaymentRequired());
    call(owner, "GET", "/cashflow", null).andExpect(status().isPaymentRequired());
    call(owner, "POST", "/expenses", "{\"name\":\"x\",\"amount\":1}").andExpect(status().isPaymentRequired());
    call(owner, "POST", "/legal/publish", "{\"signature\":\"a\"}").andExpect(status().isPaymentRequired());
    call(teacher, "POST", "/legal/report03", "{\"relation\":\"x\"}").andExpect(status().isPaymentRequired());
  }

  @Test
  void khacTrungTamLa404() throws Exception {
    pro();
    String other = token("chulop2");
    jdbc.sql("update tenants set plan = 'PRO', pro_until = null where id = (select tenant_id from users where username = 'chulop2')").update();
    String slotId = ok(owner, "POST", "/slots", slot("P1")).get("id").asString();
    String leadId = ok(owner, "POST", "/leads", "{\"name\":\"K\",\"need\":\"Toan\"}").get("id").asString();
    call(other, "PUT", "/staff/" + staffId, "{\"name\":\"x\"}").andExpect(status().isNotFound());
    call(other, "DELETE", "/staff/" + staffId, null).andExpect(status().isNotFound());
    call(other, "POST", "/slots", slot("P9")).andExpect(status().isNotFound());
    call(other, "POST", "/slots/" + slotId + "/off", null).andExpect(status().isNotFound());
    call(other, "POST", "/slots/" + slotId + "/makeup", null).andExpect(status().isNotFound());
    call(other, "POST", "/leads/" + leadId + "/advance", null).andExpect(status().isNotFound());
    // Lớp của trung tâm khác không nhận được học sinh.
    String mine = ok(other, "POST", "/leads", "{\"name\":\"L\",\"need\":\"Toan\"}").get("id").asString();
    ok(other, "POST", "/leads/" + mine + "/advance", null);
    ok(other, "POST", "/leads/" + mine + "/advance", null);
    call(other, "POST", "/leads/" + mine + "/advance", "{\"classId\":\"" + classId + "\"}").andExpect(status().isNotFound());
  }

  @Test
  void nhanSuVaTuyenSinh() throws Exception {
    pro();
    String id = ok(owner, "POST", "/staff", "{\"name\":\"Moi\",\"job\":\"Toan\"}").get("id").asString();
    assertEquals("DH", ok(owner, "PUT", "/staff/" + id, "{\"name\":\"Moi\",\"level\":\"DH\"}").get("level").asString());
    call(owner, "DELETE", "/staff/" + id, null).andExpect(status().isNoContent());
    call(owner, "POST", "/staff", "{\"name\":\"\"}").andExpect(status().isBadRequest());

    String lead = ok(owner, "POST", "/leads", "{\"name\":\"Khach\",\"need\":\"Toan\"}").get("id").asString();
    ok(owner, "POST", "/leads/" + lead + "/advance", null);
    ok(owner, "POST", "/leads/" + lead + "/advance", "{}");
    call(owner, "POST", "/leads/" + lead + "/advance", null).andExpect(status().isBadRequest());
    ok(owner, "POST", "/leads/" + lead + "/advance", "{\"classId\":\"" + classId + "\"}");
    call(owner, "POST", "/leads/" + lead + "/advance", null).andExpect(status().isConflict());
    assertEquals(1, count("select count(*) from students where tenant_id = ? and name = 'Khach'", tenant));
  }

  @Test
  void thoiKhoaBieuVaPhong() throws Exception {
    ok(owner, "POST", "/rooms", "{\"name\":\"P1\",\"capacity\":10}");
    call(owner, "POST", "/rooms", "{\"name\":\"P1\",\"capacity\":10}").andExpect(status().isConflict());
    String id = ok(owner, "POST", "/slots", slot("P1")).get("id").asString();
    call(owner, "POST", "/slots", slot("P1")).andExpect(status().isConflict());
    for (String token : new String[] {teacher, parent, pupil}) {
      call(token, "GET", "/slots", null).andExpect(jsonPath("$.length()").value(1));
    }
    assertEquals("OFF", ok(owner, "POST", "/slots/" + id + "/off", null).get("status").asString());
    call(owner, "POST", "/slots/" + id + "/off", null).andExpect(status().isConflict());
    assertEquals("CN", ok(owner, "POST", "/slots/" + id + "/makeup", null).get("day").asString());
    assertEquals(2, count("select count(*) from outbox where payload like ?", "%" + classId + "%"));
  }

  @Test
  void hoaDonLuongThuChi() throws Exception {
    pro();
    jdbc.sql("insert into attendance(id, tenant_id, student_id, class_id, day, present) values (?, ?, ?, ?, ?, true)")
        .params(UUID.randomUUID(), tenant, studentId, classId, Months.today()).update();
    JsonNode bill = ok(owner, "GET", "/bills", null).get(0);
    assertEquals(150000, bill.get("amount").asLong());
    assertEquals("UNPAID", bill.get("status").asString());
    assertEquals(1, ok(owner, "POST", "/bills/send", null).get("count").asInt());
    call(owner, "GET", "/bills?month=2026-13", null).andExpect(status().isBadRequest());

    JsonNode pay = ok(owner, "GET", "/payroll", null).get(0);
    assertEquals(1, pay.get("sessions").asInt());
    assertEquals(200000, pay.get("amount").asLong());
    String path = "/payroll/" + pay.get("id").asString() + "/pay";
    call(owner, "POST", path, null).andExpect(status().isNoContent());
    call(owner, "POST", path, null).andExpect(status().isConflict());
    call(owner, "DELETE", "/staff/" + staffId, null).andExpect(status().isConflict());

    ok(owner, "POST", "/expenses", "{\"name\":\"Dien\",\"amount\":50000}");
    call(owner, "POST", "/expenses", "{\"name\":\"x\",\"amount\":-1}").andExpect(status().isBadRequest());
    JsonNode cash = ok(owner, "GET", "/cashflow", null);
    assertEquals(250000, cash.get("expense").asLong());
    assertEquals(-250000, cash.get("balance").asLong());
    assertEquals(1, cash.get("expenses").size());
  }

  @Test
  void hoSoDayThem() throws Exception {
    pro();
    ok(owner, "PUT", "/legal", "{\"address\":\"So 1\",\"phone\":\"090\",\"place\":\"Tang 2\",\"mode\":\"Truc tiep\",\"minutes\":90}");
    ok(owner, "POST", "/legal/register", null);
    ok(owner, "POST", "/legal/publish", "{\"signature\":\"abc\"}");
    ok(teacher, "POST", "/legal/report03", "{\"relation\":\"Khong\"}");
    JsonNode p = ok(owner, "GET", "/legal", null);
    assertEquals("abc", p.get("published").asString());
    assertEquals(true, p.get("registered").asBoolean() && p.get("report03Sent").asBoolean());
    call(teacher, "GET", "/legal/report03", null)
        .andExpect(jsonPath("$.sent").value(true))
        .andExpect(jsonPath("$.classes[0].days[1]").value("T4"));
  }
}

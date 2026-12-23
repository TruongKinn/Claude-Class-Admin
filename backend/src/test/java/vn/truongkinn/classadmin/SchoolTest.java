package vn.truongkinn.classadmin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import tools.jackson.databind.JsonNode;

/** Mỗi test dựng một trung tâm riêng nên không đụng dữ liệu mẫu. */
class SchoolTest extends IntegrationTest {
  @Autowired JdbcClient jdbc;
  @Autowired PasswordEncoder passwords;

  UUID tenant;
  String owner;
  String teacher;
  String parent;
  String classA;
  String classB;
  String an;
  String chi;

  @BeforeEach
  void setUp() throws Exception {
    tenant = UUID.randomUUID();
    jdbc.sql("insert into tenants(id, name) values (?, 'Trung tâm test')").params(tenant).update();
    String key = tenant.toString().substring(0, 8);
    owner = token(user("o" + key, "OWNER"));
    String teacherName = "t" + key;
    user(teacherName, "TEACHER");
    UUID staff = UUID.randomUUID();
    jdbc.sql("insert into staff(id, tenant_id, user_id, name) select ?, ?, id, 'GV' from users where username = ?")
        .params(staff, tenant, teacherName)
        .update();
    teacher = token(teacherName);
    classA = ok(owner, HttpMethod.POST, "/api/classes",
        "{\"name\":\"A\",\"days\":[\"T4\",\"T2\"],\"time\":\"18:00\",\"teacherId\":\"" + staff + "\"}", 201)
        .get("id").asString();
    classB = ok(owner, HttpMethod.POST, "/api/classes", "{\"name\":\"B\",\"days\":[\"T3\"],\"time\":\"19:00\"}", 201)
        .get("id").asString();
    an = student(classA, "An");
    chi = student(classB, "Chi");
    String parentName = "p" + key;
    user(parentName, "PARENT");
    jdbc.sql("update students set parent_user_id = (select id from users where username = ?) where id = ?")
        .params(parentName, UUID.fromString(an))
        .update();
    parent = token(parentName);
  }

  @Test
  void diemDanhLaiKhongCongThemBuoi() throws Exception {
    String path = "/api/classes/" + classA + "/attendance";
    ok(teacher, HttpMethod.PUT, path, "{\"absentStudentIds\":[\"" + an + "\"]}", 204);
    ok(teacher, HttpMethod.PUT, path, "{\"absentStudentIds\":[]}", 204);
    JsonNode s = ok(owner, HttpMethod.GET, "/api/students/" + an, null, 200);
    assertThat(s.get("sessions").asInt()).isEqualTo(1);
    assertThat(s.get("missed").asInt()).isZero();
    assertThat(s.get("present").asBoolean()).isTrue();
    assertThat(s.get("due").asLong()).isEqualTo(150_000);
    assertThat(notices()).isEqualTo(1);
    assertThat(ok(teacher, HttpMethod.GET, path, null, 200).get("saved").asBoolean()).isTrue();
    ok(teacher, HttpMethod.PUT, path, "{\"date\":\"2999-01-01\",\"absentStudentIds\":[]}", 400);
    // Học sinh lớp khác không được đưa vào bảng điểm danh.
    ok(teacher, HttpMethod.PUT, path, "{\"absentStudentIds\":[\"" + chi + "\"]}", 404);
  }

  @Test
  void thuHaiLanKhongTrung() throws Exception {
    attend();
    String path = "/api/fees/" + an + "/collect";
    var first = CompletableFuture.supplyAsync(() -> code(owner, path));
    var second = CompletableFuture.supplyAsync(() -> code(owner, path));
    assertThat(java.util.List.of(first.get(), second.get())).containsExactlyInAnyOrder(200, 409);
    JsonNode sum = ok(owner, HttpMethod.GET, "/api/fees/summary", null, 200);
    assertThat(sum.get("collected").asLong()).isEqualTo(150_000);
    assertThat(sum.get("outstanding").asLong()).isZero();
    assertThat(sum.get("history").size()).isEqualTo(6);
    JsonNode revenue = ok(owner, HttpMethod.GET, "/api/reports/revenue", null, 200);
    assertThat(revenue.get(0).get("expected").asLong()).isEqualTo(150_000);
  }

  @Test
  void phuHuynhBaoRoiChuLopThuVaHuy() throws Exception {
    attend();
    ok(parent, HttpMethod.POST, "/api/fees/" + an + "/report", "{}", 204);
    assertThat(ok(parent, HttpMethod.GET, "/api/students/" + an, null, 200).get("status").asString())
        .isEqualTo("PENDING");
    assertThat(ok(owner, HttpMethod.POST, "/api/fees/" + an + "/collect", null, 200).get("sessions").asInt())
        .isEqualTo(1);
    ok(owner, HttpMethod.POST, "/api/fees/" + an + "/undo", null, 204);
    ok(owner, HttpMethod.POST, "/api/fees/" + an + "/undo", null, 409);
    ok(owner, HttpMethod.POST, "/api/fees/" + an + "/remind", null, 204);
    ok(owner, HttpMethod.POST, "/api/fees/remind-all", null, 402);
    assertThat(ok(owner, HttpMethod.POST, "/api/students/" + an + "/discount", null, 200).get("due").asLong())
        .isEqualTo(135_000);
    ok(parent, HttpMethod.POST, "/api/fees/" + chi + "/report", "{}", 404);
    ok(parent, HttpMethod.GET, "/api/students/" + chi, null, 404);
    ok(parent, HttpMethod.GET, "/api/fees/summary", null, 403);
    ok(owner, HttpMethod.POST, "/api/fees/" + an + "/report", "{}", 403);
    ok(owner, HttpMethod.GET, "/api/fees/summary?month=2026-13", null, 400);
  }

  @Test
  void giaoVienKhongThayTienVaLopKhac() throws Exception {
    attend();
    JsonNode classes = ok(teacher, HttpMethod.GET, "/api/classes", null, 200);
    assertThat(classes.size()).isEqualTo(1);
    JsonNode list = ok(teacher, HttpMethod.GET, "/api/students", null, 200);
    assertThat(list.size()).isEqualTo(1);
    assertThat(list.get(0).get("fee").asLong()).isZero();
    assertThat(list.get(0).get("due").asLong()).isZero();
    assertThat(list.get(0).get("paid").asLong()).isZero();
    assertThat(list.get(0).get("status").asString()).isEqualTo("UNPAID");
    ok(teacher, HttpMethod.GET, "/api/students/" + chi, null, 404);
    ok(teacher, HttpMethod.GET, "/api/students?classId=" + classB, null, 404);
    ok(teacher, HttpMethod.GET, "/api/classes/" + classB + "/attendance", null, 404);
    ok(teacher, HttpMethod.PUT, "/api/students/" + chi + "/note", "{\"note\":\"x\"}", 404);
    ok(teacher, HttpMethod.GET, "/api/fees/summary", null, 403);
    ok(teacher, HttpMethod.GET, "/api/fees/risk", null, 403);
    ok(teacher, HttpMethod.POST, "/api/fees/" + an + "/collect", null, 403);
    ok(teacher, HttpMethod.DELETE, "/api/students/" + an, null, 403);
  }

  @Test
  void gioiHanGoiFreeVaKhacTrungTam() throws Exception {
    ok(owner, HttpMethod.POST, "/api/classes", "{\"name\":\"C\",\"days\":[\"T5\"],\"time\":\"19:00\"}", 402);
    String other = token("chulop2");
    ok(other, HttpMethod.GET, "/api/students/" + an, null, 404);
    ok(other, HttpMethod.DELETE, "/api/classes/" + classA, null, 404);
    ok(other, HttpMethod.POST, "/api/students", "{\"classId\":\"" + classA + "\",\"name\":\"Lạ\"}", 404);
    ok(other, HttpMethod.POST, "/api/fees/" + an + "/collect", null, 404);
    ok(owner, HttpMethod.DELETE, "/api/classes/" + classA, null, 409);
    attend();
    JsonNode risk = ok(owner, HttpMethod.GET, "/api/fees/risk", null, 200);
    assertThat(risk.size()).isZero();
    ok(owner, HttpMethod.PUT, "/api/classes/" + classA + "/attendance", "{\"absentStudentIds\":[\"" + an + "\"]}", 204);
    risk = ok(owner, HttpMethod.GET, "/api/fees/risk", null, 200);
    assertThat(risk.get(0).get("name").isNull()).isTrue();
    ok(owner, HttpMethod.DELETE, "/api/students/" + an, null, 204);
    ok(owner, HttpMethod.GET, "/api/students/" + an, null, 404);
  }

  private void attend() throws Exception {
    ok(owner, HttpMethod.PUT, "/api/classes/" + classA + "/attendance", "{\"absentStudentIds\":[]}", 204);
  }

  private long notices() {
    return jdbc.sql("select count(*) from outbox where msg_key = ?").params(tenant.toString()).query(Long.class).single();
  }

  private String user(String username, String role) {
    jdbc.sql("insert into users(id, tenant_id, username, password_hash, full_name, role) values (?, ?, ?, ?, ?, ?)")
        .params(UUID.randomUUID(), tenant, username, passwords.encode("Demo@12345"), username, role)
        .update();
    return username;
  }

  private String student(String classId, String name) throws Exception {
    return ok(owner, HttpMethod.POST, "/api/students", "{\"classId\":\"" + classId + "\",\"name\":\"" + name + "\"}", 201)
        .get("id").asString();
  }

  private int code(String token, String path) {
    try {
      return mvc.perform(MockMvcRequestBuilders.post(path).header("Authorization", "Bearer " + token))
          .andReturn().getResponse().getStatus();
    } catch (Exception e) {
      throw new IllegalStateException(e);
    }
  }

  private JsonNode ok(String token, HttpMethod method, String path, String body, int expected) throws Exception {
    var request = MockMvcRequestBuilders.request(method, java.net.URI.create(path))
        .header("Authorization", "Bearer " + token);
    if (body != null) request.contentType(MediaType.APPLICATION_JSON).content(body);
    String out = mvc.perform(request)
        .andExpect(status().is(expected))
        .andReturn().getResponse().getContentAsString(java.nio.charset.StandardCharsets.UTF_8);
    return out.isEmpty() ? null : read(out);
  }
}

package vn.truongkinn.classadmin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.apache.kafka.clients.consumer.KafkaConsumer;
import org.apache.kafka.common.serialization.StringDeserializer;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import vn.truongkinn.classadmin.common.Outbox;
import vn.truongkinn.classadmin.school.Months;

class LearningTest extends IntegrationTest {
  @Autowired JdbcClient jdbc;
  @Autowired PasswordEncoder passwords;
  @Autowired KafkaTemplate<String, String> kafkaTemplate;

  /** Mỗi test một trung tâm riêng: lớp A (giáo viên dạy) có con/mình, lớp B người khác. */
  record World(
      UUID tenant, UUID classA, UUID classB, UUID studentA, UUID studentB,
      String owner, String teacher, String parent, String pupil, String otherPupil) {}

  World w;

  @BeforeEach
  void setUp() throws Exception {
    w = world("PRO");
  }

  private UUID insert(String sql, Object... params) {
    UUID id = UUID.randomUUID();
    var all = new ArrayList<>();
    all.add(id);
    for (Object p : params) all.add(p);
    jdbc.sql(sql).params(all).update();
    return id;
  }

  private UUID user(UUID tenant, String username, String role, String hash) {
    return insert(
        "insert into users(id, tenant_id, username, password_hash, full_name, role) values (?, ?, ?, ?, ?, ?)",
        tenant, username, hash, username, role);
  }

  private World world(String plan) throws Exception {
    String s = UUID.randomUUID().toString().substring(0, 8);
    String hash = passwords.encode("Demo@12345");
    UUID t = insert("insert into tenants(id, name, plan) values (?, ?, ?)", "T" + s, plan);
    user(t, "o" + s, "OWNER", hash);
    UUID tu = user(t, "t" + s, "TEACHER", hash);
    UUID pu = user(t, "p" + s, "PARENT", hash);
    UUID su = user(t, "s" + s, "STUDENT", hash);
    UUID su2 = user(t, "x" + s, "STUDENT", hash);
    UUID staff = insert("insert into staff(id, tenant_id, user_id, name) values (?, ?, ?, 'GV')", t, tu);
    UUID a = insert("insert into classes(id, tenant_id, name, days, start_time, teacher_id) values (?, ?, 'A', 'T2', '18:00', ?)", t, staff);
    UUID b = insert("insert into classes(id, tenant_id, name, days, start_time) values (?, ?, 'B', 'T3', '18:00')", t);
    UUID sa = insert("insert into students(id, tenant_id, class_id, user_id, parent_user_id, name) values (?, ?, ?, ?, ?, 'Con')", t, a, su, pu);
    UUID sb = insert("insert into students(id, tenant_id, class_id, user_id, name) values (?, ?, ?, ?, 'Khác')", t, b, su2);
    return new World(t, a, b, sa, sb,
        token("o" + s), token("t" + s), token("p" + s), token("s" + s), token("x" + s));
  }

  private ResultActions call(String token, MockHttpServletRequestBuilder request, String body) throws Exception {
    request.header("Authorization", "Bearer " + token);
    if (body != null) request.contentType(MediaType.APPLICATION_JSON).content(body);
    return mvc.perform(request);
  }

  private JsonNode ok(String token, MockHttpServletRequestBuilder request, String body) throws Exception {
    var response = call(token, request, body).andReturn().getResponse();
    assertThat(response.getStatus()).as(response.getContentAsString()).isBetween(200, 204);
    String text = response.getContentAsString(StandardCharsets.UTF_8);
    return text.isEmpty() ? null : read(text);
  }

  private void expect(int code, String token, MockHttpServletRequestBuilder request, String body) throws Exception {
    call(token, request, body).andExpect(status().is(code));
  }

  private List<String> notices(String token) throws Exception {
    var out = new ArrayList<String>();
    ok(token, get("/api/notices"), null).forEach(n -> out.add(n.get("body").asString()));
    return out;
  }

  private String homework(UUID classId, String title) {
    return "{\"classId\":\"" + classId + "\",\"title\":\"" + title + "\",\"due\":\"" + Months.today().plusDays(3) + "\"}";
  }

  @Test
  void baiTapNopVaChamDiemTheoQuyen() throws Exception {
    String hw = ok(w.teacher, post("/api/homeworks"), homework(w.classA, "Bài 1")).get("id").asString();
    expect(404, w.teacher, post("/api/homeworks"), homework(w.classB, "Lớp khác"));
    expect(403, w.parent, post("/api/homeworks"), homework(w.classA, "x"));
    expect(400, w.owner, post("/api/homeworks"), homework(w.classA, ""));

    String answer = "{\"answer\":\"x = 2\"}";
    expect(403, w.owner, post("/api/homeworks/" + hw + "/submission"), answer);
    expect(404, w.otherPupil, post("/api/homeworks/" + hw + "/submission"), answer);
    expect(201, w.pupil, post("/api/homeworks/" + hw + "/submission"), answer);
    expect(200, w.pupil, post("/api/homeworks/" + hw + "/submission"), "{\"answer\":\"x = 3\"}");

    String score = "/api/homeworks/" + hw + "/submissions/" + w.studentA + "/score";
    expect(403, w.pupil, put(score), "{\"score\":10}");
    expect(400, w.teacher, put(score), "{\"score\":11}");
    expect(404, w.teacher, put("/api/homeworks/" + hw + "/submissions/" + w.studentB + "/score"), "{\"score\":5}");
    expect(204, w.teacher, put(score), "{\"score\":9}");
    expect(409, w.pupil, post("/api/homeworks/" + hw + "/submission"), answer);

    var seen = ok(w.parent, get("/api/homeworks"), null);
    assertThat(seen.get(0).get("submissions").get(0).get("score").asInt()).isEqualTo(9);
    assertThat(seen.get(0).get("submissions").get(0).get("answer").asString()).isEqualTo("x = 3");
    assertThat(ok(w.otherPupil, get("/api/homeworks"), null).size()).isZero();

    World other = world("PRO");
    expect(404, other.owner, put(score), "{\"score\":1}");
    expect(404, other.owner, post("/api/homeworks"), homework(w.classA, "Trộm"));
  }

  @Test
  void donXinNghi() throws Exception {
    String body = "{\"studentId\":\"" + w.studentA + "\",\"date\":\"" + Months.today().plusDays(1) + "\",\"reason\":\"Ốm\"}";
    expect(403, w.owner, post("/api/leaves"), body);
    expect(404, w.parent, post("/api/leaves"), body.replace(w.studentA.toString(), w.studentB.toString()));
    String id = ok(w.parent, post("/api/leaves"), body).get("id").asString();
    expect(409, w.parent, post("/api/leaves"), body);
    expect(403, w.pupil, get("/api/leaves"), null);
    expect(403, w.parent, post("/api/leaves/" + id + "/decide"), "{\"approve\":true}");
    expect(400, w.teacher, post("/api/leaves/" + id + "/decide"), "{}");
    World other = world("PRO");
    expect(404, other.owner, post("/api/leaves/" + id + "/decide"), "{\"approve\":true}");
    assertThat(ok(other.owner, get("/api/leaves"), null).size()).isZero();
    expect(204, w.teacher, post("/api/leaves/" + id + "/decide"), "{\"approve\":true}");
    expect(409, w.owner, post("/api/leaves/" + id + "/decide"), "{\"approve\":false}");
    var list = ok(w.parent, get("/api/leaves"), null);
    assertThat(list.get(0).get("status").asString()).isEqualTo("APPROVED");
    assertThat(list.get(0).get("studentName").asString()).isEqualTo("Con");
  }

  @Test
  void diemThang() throws Exception {
    expect(204, w.teacher, put("/api/marks/" + w.studentA), "{\"score\":7}");
    expect(204, w.teacher, put("/api/marks/" + w.studentA), "{\"score\":8}");
    expect(404, w.teacher, put("/api/marks/" + w.studentB), "{\"score\":8}");
    expect(403, w.parent, put("/api/marks/" + w.studentA), "{\"score\":8}");
    expect(400, w.owner, put("/api/marks/" + w.studentA), "{\"score\":8,\"month\":\"2026-13\"}");
    expect(400, w.owner, get("/api/marks?month=abc"), null);
    var mine = ok(w.parent, get("/api/marks"), null);
    assertThat(mine.size()).isEqualTo(1);
    assertThat(mine.get(0).get("score").asInt()).isEqualTo(8);
    assertThat(ok(w.otherPupil, get("/api/marks"), null).size()).isZero();
    World other = world("PRO");
    expect(404, other.owner, put("/api/marks/" + w.studentA), "{\"score\":1}");
  }

  @Test
  void cauHoiDeThiCanPro() throws Exception {
    World free = world("FREE");
    expect(402, free.owner, get("/api/questions"), null);
    expect(402, free.teacher, post("/api/questions"), "{\"body\":\"1+1?\"}");
    expect(402, free.owner, get("/api/exams"), null);
    expect(200, free.pupil, get("/api/exams/open"), null);
    expect(403, w.parent, get("/api/questions"), null);
    expect(403, w.teacher, post("/api/exams"), null);

    expect(400, w.owner, post("/api/exams"), null);
    String q = ok(w.teacher, post("/api/questions"), "{\"body\":\"1+1?\"}").get("id").asString();
    String exam = ok(w.owner, post("/api/exams"), null).get("id").asString();
    assertThat(ok(w.pupil, get("/api/exams/open"), null).size()).isZero();
    World other = world("PRO");
    expect(404, other.owner, post("/api/exams/" + exam + "/toggle"), null);
    expect(404, other.owner, delete("/api/questions/" + q), null);
    assertThat(ok(w.owner, post("/api/exams/" + exam + "/toggle"), null).get("open").asBoolean()).isTrue();
    assertThat(ok(w.pupil, get("/api/exams/open"), null).get(0).get("questionCount").asInt()).isEqualTo(1);
    expect(204, w.teacher, delete("/api/questions/" + q), null);
  }

  @Test
  void taiLieuChiThayCaiDaChiaSe() throws Exception {
    String id = ok(w.teacher, post("/api/documents"), "{\"name\":\"Công thức\"}").get("id").asString();
    assertThat(ok(w.pupil, get("/api/documents"), null).size()).isZero();
    expect(403, w.pupil, post("/api/documents/" + id + "/toggle"), null);
    expect(404, world("PRO").owner, post("/api/documents/" + id + "/toggle"), null);
    ok(w.owner, post("/api/documents/" + id + "/toggle"), null);
    assertThat(ok(w.parent, get("/api/documents"), null).get(0).get("name").asString()).isEqualTo("Công thức");
  }

  /** Đầu-cuối: thao tác -> outbox -> Kafka -> bảng notices -> GET /notices, đúng người nhận. */
  @Test
  void thongBaoDiTuOutboxQuaKafka() throws Exception {
    ok(w.teacher, post("/api/homeworks"), homework(w.classA, "Hình học"));
    expect(204, w.owner, put("/api/marks/" + w.studentA), "{\"score\":6}");
    await().atMost(Duration.ofSeconds(30)).untilAsserted(() -> {
      assertThat(notices(w.parent)).anyMatch(b -> b.contains("Hình học")).anyMatch(b -> b.contains("Điểm kiểm tra"));
    });
    assertThat(notices(w.pupil)).hasSize(2);
    assertThat(notices(w.owner)).hasSize(2);
    // Giáo viên không thấy thông báo riêng của học sinh; người lớp khác không thấy gì.
    assertThat(notices(w.teacher)).singleElement().asString().contains("Hình học");
    assertThat(notices(w.otherPupil)).isEmpty();
    assertThat(notices(world("PRO").owner)).isEmpty();
  }

  @Test
  void trungEventIdChiGhiMotLanVaBanTinLoiVaoDeadLetter() throws Exception {
    String event = json.writeValueAsString(
        new Outbox.NoticeEvent(UUID.randomUUID(), w.tenant, null, null, "Chỉ một lần"));
    String poison = "khong-phai-json-" + UUID.randomUUID();
    // Trung tâm không tồn tại: lỗi khóa ngoại, được thử lại rồi mới vào dead-letter.
    String orphan = json.writeValueAsString(
        new Outbox.NoticeEvent(UUID.randomUUID(), UUID.randomUUID(), null, null, "Mồ côi"));
    String key = w.tenant.toString();
    for (String payload : List.of(event, event, poison, orphan)) {
      kafkaTemplate.send(Outbox.NOTICES, key, payload).get();
    }
    kafkaTemplate.send(Outbox.NOTICES, key, json.writeValueAsString(
        new Outbox.NoticeEvent(UUID.randomUUID(), w.tenant, null, null, "Sau cùng"))).get();

    await().atMost(Duration.ofSeconds(40)).until(() -> notices(w.owner).contains("Sau cùng"));
    assertThat(notices(w.owner)).containsExactlyInAnyOrder("Chỉ một lần", "Sau cùng");

    Map<String, Object> config = Map.of(
        "bootstrap.servers", KAFKA.getBootstrapServers(),
        "group.id", "test-" + UUID.randomUUID(),
        "auto.offset.reset", "earliest");
    try (var consumer = new KafkaConsumer<>(config, new StringDeserializer(), new StringDeserializer())) {
      consumer.subscribe(List.of("classadmin.notices-dlt"));
      var dead = new ArrayList<String>();
      await().atMost(Duration.ofSeconds(30)).untilAsserted(() -> {
        consumer.poll(Duration.ofMillis(500)).forEach(r -> dead.add(r.value()));
        assertThat(dead).contains(poison, orphan);
      });
    }
  }
}

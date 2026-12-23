package vn.truongkinn.classadmin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.net.URI;
import java.net.URLDecoder;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.time.Duration;
import java.util.Base64;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.kafka.KafkaContainer;
import org.testcontainers.postgresql.PostgreSQLContainer;
import tools.jackson.databind.json.JsonMapper;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.containers.wait.strategy.Wait;
import org.testcontainers.utility.MountableFile;
import tools.jackson.databind.JsonNode;
import vn.truongkinn.classadmin.identity.IdentityProvider;
import vn.truongkinn.classadmin.identity.IdentitySync;

/** Keycloak thật với đúng realm của dự án: đăng nhập PKCE và đồng bộ hai chiều. */
@SpringBootTest(properties = "app.rate-limit.enabled=false")
@AutoConfigureMockMvc
@ActiveProfiles("dev")
class KeycloakTest {
  @ServiceConnection static PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:17-alpine");
  @ServiceConnection static KafkaContainer kafka = new KafkaContainer("apache/kafka:4.1.0");
  static final GenericContainer<?> REDIS = new GenericContainer<>("redis:7-alpine").withExposedPorts(6379);

  static final GenericContainer<?> KEYCLOAK =
      new GenericContainer<>("quay.io/keycloak/keycloak:26.8.4")
          .withCommand("start-dev", "--import-realm")
          .withEnv("KC_BOOTSTRAP_ADMIN_USERNAME", "admin")
          .withEnv("KC_BOOTSTRAP_ADMIN_PASSWORD", "admin")
          .withEnv("KC_SYNC_SECRET", "dev-only-sync-secret")
          .withCopyFileToContainer(
              MountableFile.forHostPath(Path.of("..", "keycloak", "realm.json")), "/opt/keycloak/data/import/realm.json")
          .withCopyFileToContainer(
              MountableFile.forHostPath(Path.of("..", "keycloak", "themes", "classadmin")), "/opt/keycloak/themes/classadmin")
          .withExposedPorts(8080)
          .waitingFor(Wait.forHttp("/realms/class-admin").forPort(8080).withStartupTimeout(Duration.ofMinutes(4)));

  static {
    postgres.start();
    kafka.start();
    REDIS.start();
    KEYCLOAK.start();
  }

  private static String base() {
    return "http://" + KEYCLOAK.getHost() + ":" + KEYCLOAK.getMappedPort(8080);
  }

  @DynamicPropertySource
  static void keycloak(DynamicPropertyRegistry registry) {
    registry.add("spring.data.redis.host", REDIS::getHost);
    registry.add("spring.data.redis.port", () -> REDIS.getMappedPort(6379));
    registry.add("app.keycloak.public-url", KeycloakTest::base);
    registry.add("app.keycloak.internal-url", KeycloakTest::base);
  }

  @Autowired MockMvc mvc;
  @Autowired JsonMapper json;
  @Autowired JdbcClient jdbc;
  @Autowired IdentityProvider identities;
  @Autowired IdentitySync sync;

  private JsonNode read(String body) {
    return json.readTree(body);
  }

  private final HttpClient http = HttpClient.newHttpClient();
  private static final String REDIRECT = "http://localhost:4200/auth/callback";

  private static String enc(String s) {
    return URLEncoder.encode(s, StandardCharsets.UTF_8);
  }

  private HttpResponse<String> send(HttpRequest.Builder request) throws Exception {
    return http.send(request.build(), HttpResponse.BodyHandlers.ofString());
  }

  private HttpRequest.Builder form(String url, String body) {
    return HttpRequest.newBuilder(URI.create(url)).header("Content-Type", "application/x-www-form-urlencoded")
        .POST(HttpRequest.BodyPublishers.ofString(body));
  }

  /** Đi đúng luồng trình duyệt: trang đăng nhập -> code -> token. null nếu Keycloak không cho vào. */
  private String login(String username, String password) throws Exception {
    String verifier = "v".repeat(64);
    String challenge = Base64.getUrlEncoder().withoutPadding()
        .encodeToString(MessageDigest.getInstance("SHA-256").digest(verifier.getBytes()));
    var page = send(HttpRequest.newBuilder(URI.create(base() + "/realms/class-admin/protocol/openid-connect/auth"
        + "?client_id=class-admin-app&response_type=code&scope=openid&redirect_uri=" + enc(REDIRECT)
        + "&code_challenge_method=S256&code_challenge=" + challenge)));
    var action = Pattern.compile("action=\"([^\"]+)\"").matcher(page.body());
    assertThat(action.find()).isTrue();
    // Đúng theme của app, không phải trang mặc định của Keycloak.
    assertThat(page.body()).contains("class=\"headline\"");
    String cookies = page.headers().allValues("set-cookie").stream().map(c -> c.split(";")[0])
        .collect(Collectors.joining("; "));
    var submitted = send(form(action.group(1).replace("&amp;", "&"),
        "username=" + enc(username) + "&password=" + enc(password)).header("Cookie", cookies));
    String location = submitted.headers().firstValue("location").orElse("");
    if (!location.startsWith(REDIRECT)) return null;
    String code = URLDecoder.decode(location.replaceAll(".*[?&]code=([^&]+).*", "$1"), StandardCharsets.UTF_8);
    var token = send(form(base() + "/realms/class-admin/protocol/openid-connect/token",
        "grant_type=authorization_code&client_id=class-admin-app&code=" + enc(code) + "&redirect_uri=" + enc(REDIRECT)
            + "&code_verifier=" + verifier));
    return read(token.body()).get("access_token").asString();
  }

  /** Quản trị Keycloak (không phải app) khóa một tài khoản. */
  private void disableFromConsole(String identityId) throws Exception {
    JsonNode admin = read(send(form(base() + "/realms/master/protocol/openid-connect/token",
        "grant_type=password&client_id=admin-cli&username=admin&password=admin")).body());
    var res = send(HttpRequest.newBuilder(URI.create(base() + "/admin/realms/class-admin/users/" + identityId))
        .header("Authorization", "Bearer " + admin.get("access_token").asString())
        .header("Content-Type", "application/json")
        .PUT(HttpRequest.BodyPublishers.ofString("{\"enabled\":false}")));
    assertThat(res.statusCode()).isEqualTo(204);
  }

  @Test
  void dangNhapVaDongBoHaiChieu() throws Exception {
    String name = "kc.chu.lop";
    String password = "Matkhau@123";
    mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
            .content("{\"centerName\":\"KC\",\"fullName\":\"Chủ KC\",\"username\":\"" + name + "\",\"password\":\"" + password + "\"}"))
        .andExpect(status().isCreated());
    var identity = identities.findByUsername(name).orElseThrow();
    assertThat(identity.fullName()).isEqualTo("Chủ KC");

    assertThat(login(name, "sai-mat-khau")).isNull();
    String token = login(name, password);
    mvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + token)).andExpect(status().isOk());

    // Keycloak -> app: khóa ở trang quản trị, job pull đưa qua Kafka về database.
    Thread.sleep(1100);
    disableFromConsole(identity.id());
    sync.pull();
    await().atMost(Duration.ofSeconds(60)).until(() -> !jdbc.sql("select active from users where username = ?")
        .param(name).query(Boolean.class).single());
    mvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + token)).andExpect(status().isUnauthorized());

    // App -> Keycloak: mở lại trong database, đối soát đẩy sang.
    jdbc.sql("update users set active = true where username = ?").param(name).update();
    sync.reconcile();
    assertThat(identities.find(identity.id()).orElseThrow().enabled()).isTrue();
    assertThat(login(name, password)).isNotNull();
  }
}

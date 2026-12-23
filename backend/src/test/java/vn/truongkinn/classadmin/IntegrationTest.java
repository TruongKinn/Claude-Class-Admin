package vn.truongkinn.classadmin;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.kafka.KafkaContainer;
import org.testcontainers.postgresql.PostgreSQLContainer;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * Chạy với PostgreSQL, Redis, Kafka thật trong container, có dữ liệu mẫu. Các lớp test dùng chung
 * container và dữ liệu, nên test phải tự tạo dữ liệu mình sửa.
 */
@SpringBootTest(properties = "app.rate-limit.enabled=false")
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Import(FakeIdentity.class)
public abstract class IntegrationTest {
  static final PostgreSQLContainer POSTGRES = new PostgreSQLContainer("postgres:17-alpine");
  static final KafkaContainer KAFKA = new KafkaContainer("apache/kafka:4.1.0");
  static final GenericContainer<?> REDIS = new GenericContainer<>("redis:7-alpine").withExposedPorts(6379);

  static {
    POSTGRES.start();
    KAFKA.start();
    REDIS.start();
  }

  @ServiceConnection static PostgreSQLContainer postgres = POSTGRES;
  @ServiceConnection static KafkaContainer kafka = KAFKA;

  @DynamicPropertySource
  static void redis(DynamicPropertyRegistry registry) {
    registry.add("spring.data.redis.host", REDIS::getHost);
    registry.add("spring.data.redis.port", () -> REDIS.getMappedPort(6379));
  }

  @Autowired protected MockMvc mvc;
  @Autowired protected JsonMapper json;

  @Autowired private JdbcClient database;

  /** Token của một tài khoản; tài khoản chèn thẳng vào database thì được cấp định danh tại đây. */
  protected String token(String username) throws Exception {
    database.sql("update users set keycloak_id = gen_random_uuid()::text where username = ? and keycloak_id is null")
        .param(username).update();
    return FakeIdentity.token(database.sql("select keycloak_id from users where username = ?")
        .param(username).query(String.class).single());
  }

  protected JsonNode read(String body) {
    return json.readTree(body);
  }
}

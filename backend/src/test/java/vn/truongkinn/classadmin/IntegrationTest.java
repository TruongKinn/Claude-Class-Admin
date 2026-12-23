package vn.truongkinn.classadmin;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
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

  protected String token(String username) throws Exception {
    return read(mvc.perform(MockMvcRequestBuilders.post("/api/auth/login")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"username\":\"" + username + "\",\"password\":\"Demo@12345\"}"))
        .andReturn().getResponse().getContentAsString()).get("accessToken").asString();
  }

  protected JsonNode read(String body) {
    return json.readTree(body);
  }
}

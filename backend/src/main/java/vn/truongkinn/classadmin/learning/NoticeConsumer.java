package vn.truongkinn.classadmin.learning;

import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;
import vn.truongkinn.classadmin.common.Outbox;

/** Nhận sự kiện thông báo từ Kafka và ghi vào bảng notices. */
@Component
public class NoticeConsumer {
  private final JdbcClient jdbc;
  private final JsonMapper json;

  public NoticeConsumer(JdbcClient jdbc, JsonMapper json) {
    this.jdbc = jdbc;
    this.json = json;
  }

  @KafkaListener(
      topics = Outbox.NOTICES,
      groupId = "class-admin-notices",
      containerFactory = NoticeKafkaConfig.FACTORY)
  public void on(String payload) {
    var e = json.readValue(payload, Outbox.NoticeEvent.class);
    if (e == null || e.eventId() == null || e.tenantId() == null || e.body() == null || e.body().isBlank()) {
      throw new IllegalArgumentException("Bản tin thông báo thiếu dữ liệu");
    }
    String body = e.body().length() > 1000 ? e.body().substring(0, 1000) : e.body();
    // Kafka giao ít nhất một lần: trùng eventId thì bỏ qua.
    jdbc.sql(
            "insert into notices(id, tenant_id, student_id, class_id, body, event_id) "
                + "values (?, ?, ?, ?, ?, ?) on conflict (event_id) do nothing")
        .params(UUID.randomUUID(), e.tenantId(), e.studentId(), e.classId(), body, e.eventId())
        .update();
  }
}

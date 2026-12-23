package vn.truongkinn.classadmin.common;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.UUID;
import java.util.concurrent.TimeUnit;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

/**
 * Transactional outbox: sự kiện ghi cùng giao dịch với dữ liệu, rồi được đẩy lên Kafka. Giao ít
 * nhất một lần, nên bên nhận phải chống trùng theo eventId.
 */
@Component
public class Outbox {
  public static final String NOTICES = "classadmin.notices";
  public static final String PAYMENTS = "classadmin.payments";
  public static final String IDENTITY = "classadmin.identity";
  public static final String IDENTITY_INBOUND = "classadmin.identity-inbound";
  public static final String JOBS = "classadmin.jobs";
  public static final String JOB_ALERTS = "classadmin.jobs.alerts";

  private final JdbcClient jdbc;
  private final KafkaTemplate<String, String> kafka;
  private final JsonMapper json;

  public Outbox(JdbcClient jdbc, KafkaTemplate<String, String> kafka, JsonMapper json) {
    this.jdbc = jdbc;
    this.kafka = kafka;
    this.json = json;
  }

  @Transactional(propagation = Propagation.MANDATORY)
  public void publish(String topic, String key, Object event) {
    jdbc.sql("insert into outbox(id, topic, msg_key, payload) values (?, ?, ?, ?)")
        .params(UUID.randomUUID(), topic, key, json.writeValueAsString(event))
        .update();
  }

  /** Báo cho phụ huynh/học sinh. studentId và classId cùng null = cả trung tâm. */
  @Transactional(propagation = Propagation.MANDATORY)
  public void notice(UUID tenantId, UUID studentId, UUID classId, String body) {
    publish(NOTICES, tenantId.toString(), new NoticeEvent(UUID.randomUUID(), tenantId, studentId, classId, body));
  }

  public record NoticeEvent(UUID eventId, UUID tenantId, UUID studentId, UUID classId, String body) {}

  @Scheduled(fixedDelayString = "${app.outbox-delay:1000}")
  @Transactional
  public void relay() {
    var rows =
        jdbc.sql("select id, topic, msg_key, payload from outbox where sent_at is null order by created_at limit 100 for update skip locked")
            .query((rs, n) -> new String[] {rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4)})
            .list();
    for (var row : rows) {
      try {
        kafka.send(row[1], row[2], row[3]).get(5, TimeUnit.SECONDS);
      } catch (InterruptedException e) {
        Thread.currentThread().interrupt();
        return;
      } catch (Exception e) {
        return; // Kafka chưa sẵn sàng: giữ lại, lần sau gửi tiếp.
      }
      jdbc.sql("update outbox set sent_at = ? where id = ?")
          .params(Timestamp.from(Instant.now()), UUID.fromString(row[0]))
          .update();
    }
  }
}

package vn.truongkinn.classadmin.identity;

import org.springframework.kafka.annotation.BackOff;
import org.springframework.kafka.annotation.DltHandler;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.annotation.RetryableTopic;
import org.springframework.kafka.support.KafkaHeaders;
import org.springframework.messaging.handler.annotation.Header;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;
import vn.truongkinn.classadmin.common.Outbox;

/** Hai chiều đồng bộ. Lỗi thì thử lại giãn dần qua retry topic, hết lượt vào DLT. */
@Component
class IdentityConsumers {
  private final IdentitySync sync;
  private final JsonMapper json;

  IdentityConsumers(IdentitySync sync, JsonMapper json) {
    this.sync = sync;
    this.json = json;
  }

  @RetryableTopic(attempts = "4", backOff = @BackOff(delay = 2000, multiplier = 3))
  @KafkaListener(topics = Outbox.IDENTITY, groupId = "class-admin-identity")
  void outbound(String payload) {
    var event = json.readValue(payload, IdentitySync.UserEvent.class);
    try {
      sync.push(event.userId());
    } catch (RuntimeException e) {
      sync.failed(event.userId(), e.getMessage());
      throw e;
    }
  }

  @RetryableTopic(attempts = "4", backOff = @BackOff(delay = 2000, multiplier = 3))
  @KafkaListener(topics = Outbox.IDENTITY_INBOUND, groupId = "class-admin-identity")
  void inbound(String payload) {
    sync.apply(json.readValue(payload, IdentitySync.InboundEvent.class).identityId());
  }

  @DltHandler
  void dead(String payload, @Header(KafkaHeaders.RECEIVED_TOPIC) String topic) {
    org.slf4j.LoggerFactory.getLogger(getClass()).error("Đồng bộ thất bại hẳn, topic {}: {}", topic, payload);
  }
}

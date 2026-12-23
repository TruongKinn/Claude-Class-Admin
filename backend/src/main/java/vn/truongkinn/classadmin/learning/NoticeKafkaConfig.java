package vn.truongkinn.classadmin.learning;

import org.apache.kafka.clients.admin.NewTopic;
import org.apache.kafka.common.TopicPartition;
import org.springframework.boot.kafka.autoconfigure.ConcurrentKafkaListenerContainerFactoryConfigurer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.config.ConcurrentKafkaListenerContainerFactory;
import org.springframework.kafka.config.TopicBuilder;
import org.springframework.kafka.core.ConsumerFactory;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.listener.DeadLetterPublishingRecoverer;
import org.springframework.kafka.listener.DefaultErrorHandler;
import org.springframework.util.backoff.FixedBackOff;
import tools.jackson.core.JacksonException;
import vn.truongkinn.classadmin.common.Outbox;

/**
 * Listener thông báo có factory riêng để việc thử lại và dead-letter không ảnh hưởng listener của
 * phân hệ khác.
 */
@Configuration
public class NoticeKafkaConfig {
  public static final String FACTORY = "noticeListenerFactory";
  public static final String DEAD_LETTERS = Outbox.NOTICES + "-dlt";

  @Bean
  NewTopic noticesTopic() {
    return TopicBuilder.name(Outbox.NOTICES).partitions(1).replicas(1).build();
  }

  @Bean
  NewTopic noticesDeadLetterTopic() {
    return TopicBuilder.name(DEAD_LETTERS).partitions(1).replicas(1).build();
  }

  @Bean(FACTORY)
  @SuppressWarnings("unchecked")
  ConcurrentKafkaListenerContainerFactory<Object, Object> noticeListenerFactory(
      ConcurrentKafkaListenerContainerFactoryConfigurer configurer,
      ConsumerFactory<?, ?> consumers,
      KafkaTemplate<String, String> kafka) {
    var factory = new ConcurrentKafkaListenerContainerFactory<Object, Object>();
    configurer.configure(factory, (ConsumerFactory<Object, Object>) consumers);
    // Partition -1: để Kafka tự chọn, không phụ thuộc số partition của topic gốc.
    var recoverer =
        new DeadLetterPublishingRecoverer(kafka, (r, e) -> new TopicPartition(DEAD_LETTERS, -1));
    var handler = new DefaultErrorHandler(recoverer, new FixedBackOff(1000, 3));
    // Bản tin hỏng thì thử lại cũng vô ích: đưa thẳng vào dead-letter.
    handler.addNotRetryableExceptions(JacksonException.class, IllegalArgumentException.class);
    factory.setCommonErrorHandler(handler);
    return factory;
  }
}

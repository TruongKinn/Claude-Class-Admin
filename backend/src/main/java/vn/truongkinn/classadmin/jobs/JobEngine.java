package vn.truongkinn.classadmin.jobs;

import java.net.InetAddress;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.time.ZonedDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.scheduling.support.CronExpression;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.json.JsonMapper;
import vn.truongkinn.classadmin.common.Audit;
import vn.truongkinn.classadmin.common.Outbox;
import vn.truongkinn.classadmin.school.Months;

/**
 * Ba vai trong một lớp:
 *
 * <ul>
 *   <li>scheduler: đến giờ thì ghi một lượt chạy và phát lên Kafka (khóa dòng nên nhiều máy chạy
 *       cùng lúc cũng không phát trùng);
 *   <li>worker: consumer Kafka, giành lượt rồi thực thi, gửi nhịp tim trong khi chạy;
 *   <li>supervisor: phát lại lượt đến hạn thử lại, phát hiện lượt treo hoặc bị rơi, hết lượt thử thì
 *       đánh dấu DEAD và cảnh báo.
 * </ul>
 */
@Component
public class JobEngine {
  public record JobMessage(UUID runId) {}

  private static final Logger log = LoggerFactory.getLogger(JobEngine.class);
  private static final Duration HEARTBEAT = Duration.ofSeconds(10);
  private static final Duration LOST_HEARTBEAT = Duration.ofSeconds(60);
  private static final Duration LOST_MESSAGE = Duration.ofMinutes(2);

  private final Map<String, Job> jobs;
  private final JdbcClient jdbc;
  private final TransactionTemplate tx;
  private final Outbox outbox;
  private final JsonMapper json;
  private final Audit audit;
  private final ScheduledExecutorService heart = Executors.newSingleThreadScheduledExecutor(
      Thread.ofPlatform().daemon().name("job-heartbeat").factory());
  private volatile boolean ready;

  public JobEngine(List<Job> jobs, JdbcClient jdbc, TransactionTemplate tx, Outbox outbox, JsonMapper json, Audit audit) {
    this.jobs = jobs.stream().collect(Collectors.toMap(Job::name, Function.identity()));
    this.jdbc = jdbc;
    this.tx = tx;
    this.outbox = outbox;
    this.json = json;
    this.audit = audit;
  }

  Map<String, Job> jobs() {
    return jobs;
  }

  @EventListener(ApplicationReadyEvent.class)
  @org.springframework.core.annotation.Order(0)
  public void register() {
    for (Job job : jobs.values()) {
      jdbc.sql("insert into scheduled_job(name, cron, enabled, next_run_at) values (?, ?, ?, ?) on conflict (name) do nothing")
          .params(job.name(), job.defaultCron(), job.enabledByDefault(), next(job.defaultCron()))
          .update();
    }
    ready = true;
  }

  static Timestamp next(String cron) {
    return Timestamp.from(CronExpression.parse(cron).next(ZonedDateTime.now(Months.ZONE)).toInstant());
  }

  @Scheduled(fixedDelayString = "${app.jobs.tick:1000}")
  public void schedule() {
    if (!ready) return;
    tx.executeWithoutResult(s -> {
      var due = jdbc.sql("select name, cron from scheduled_job where enabled and next_run_at <= now() for update skip locked")
          .query((rs, n) -> new String[] {rs.getString(1), rs.getString(2)})
          .list();
      for (var row : due) {
        if (jobs.containsKey(row[0])) enqueue(row[0], "SCHEDULE");
        jdbc.sql("update scheduled_job set next_run_at = ? where name = ?").params(next(row[1]), row[0]).update();
      }
    });
  }

  /** null nếu job đang có lượt chờ hoặc đang chạy. Phải gọi trong giao dịch. */
  UUID enqueue(String name, String trigger) {
    UUID id = UUID.randomUUID();
    int added = jdbc.sql("insert into job_run(id, job_name, trigger_type, status) values (?, ?, ?, 'QUEUED') on conflict do nothing")
        .params(id, name, trigger)
        .update();
    if (added == 0) return null;
    send(id, name);
    return id;
  }

  private void send(UUID runId, String name) {
    outbox.publish(Outbox.JOBS, name, new JobMessage(runId));
  }

  @KafkaListener(topics = Outbox.JOBS, groupId = "class-admin-jobs")
  public void work(String payload) {
    UUID id = json.readValue(payload, JobMessage.class).runId();
    // Giành lượt: tin giao lặp hoặc máy khác đã nhận thì bỏ qua.
    String name = jdbc.sql("update job_run set status = 'RUNNING', started_at = now(), heartbeat_at = now()"
            + " where id = ? and status = 'QUEUED' returning job_name")
        .param(id)
        .query(String.class)
        .optional()
        .orElse(null);
    if (name == null) return;
    Job job = jobs.get(name);
    var beat = heart.scheduleAtFixedRate(
        () -> jdbc.sql("update job_run set heartbeat_at = now() where id = ? and status = 'RUNNING'").param(id).update(),
        HEARTBEAT.toMillis(), HEARTBEAT.toMillis(), TimeUnit.MILLISECONDS);
    try {
      if (job == null) throw new IllegalStateException("Không còn job " + name);
      String message = job.run();
      jdbc.sql("update job_run set status = 'SUCCEEDED', finished_at = now(), message = left(?, 500) where id = ? and status = 'RUNNING'")
          .params(message, id)
          .update();
    } catch (RuntimeException e) {
      log.warn("Job {} lỗi", name, e);
      tx.executeWithoutResult(s -> fail(id, String.valueOf(e.getMessage())));
    } finally {
      beat.cancel(false);
    }
  }

  /** Lượt đang chạy bị lỗi: hẹn thử lại, hoặc DEAD khi hết lượt. */
  private void fail(UUID id, String message) {
    var row = jdbc.sql("select job_name, attempt from job_run where id = ? and status = 'RUNNING' for update")
        .param(id)
        .query((rs, n) -> Map.entry(rs.getString(1), rs.getInt(2)))
        .optional()
        .orElse(null);
    if (row == null) return;
    Job job = jobs.get(row.getKey());
    if (job != null && row.getValue() < job.maxAttempts()) {
      Instant when = Instant.now().plusSeconds(15L << (row.getValue() - 1));
      jdbc.sql("update job_run set status = 'RETRY', not_before = ?, message = left(?, 500) where id = ?")
          .params(Timestamp.from(when), message, id)
          .update();
    } else {
      jdbc.sql("update job_run set status = 'DEAD', finished_at = now(), message = left(?, 500) where id = ?")
          .params(message, id)
          .update();
      audit.log(null, null, "job_dead", row.getKey());
      outbox.publish(Outbox.JOB_ALERTS, row.getKey(), Map.of("runId", id, "job", row.getKey(), "message", message));
    }
  }

  @Scheduled(fixedDelayString = "${app.jobs.supervise:5000}")
  public void supervise() {
    if (!ready) return;
    tx.executeWithoutResult(s -> {
      var retry = jdbc.sql("update job_run set status = 'QUEUED', attempt = attempt + 1, queued_at = now()"
              + " where status = 'RETRY' and not_before <= now() returning id, job_name")
          .query((rs, n) -> Map.entry(rs.getObject(1, UUID.class), rs.getString(2)))
          .list();
      retry.forEach(r -> send(r.getKey(), r.getValue()));

      // Tin Kafka bị rơi: phát lại.
      var lost = jdbc.sql("update job_run set queued_at = now() where status = 'QUEUED' and queued_at < ? returning id, job_name")
          .param(Timestamp.from(Instant.now().minus(LOST_MESSAGE)))
          .query((rs, n) -> Map.entry(rs.getObject(1, UUID.class), rs.getString(2)))
          .list();
      lost.forEach(r -> send(r.getKey(), r.getValue()));

      // Máy chạy đã chết (mất nhịp tim) hoặc chạy quá lâu.
      var running = jdbc.sql("select id, job_name, started_at, heartbeat_at from job_run where status = 'RUNNING' for update skip locked")
          .query((rs, n) -> new Object[] {rs.getObject(1, UUID.class), rs.getString(2),
              rs.getTimestamp(3).toInstant(), rs.getTimestamp(4).toInstant()})
          .list();
      for (var run : running) {
        Job job = jobs.get((String) run[1]);
        if (((Instant) run[3]).isBefore(Instant.now().minus(LOST_HEARTBEAT))) {
          fail((UUID) run[0], "Mất tín hiệu từ máy chạy job.");
        } else if (job != null && ((Instant) run[2]).isBefore(Instant.now().minus(job.timeout()))) {
          fail((UUID) run[0], "Chạy quá thời gian cho phép.");
        }
      }
    });
  }
}

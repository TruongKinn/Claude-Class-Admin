package vn.truongkinn.classadmin.jobs;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.truongkinn.classadmin.common.ApiException;
import vn.truongkinn.classadmin.common.Audit;
import vn.truongkinn.classadmin.security.CurrentUser;

/** Job là của cả nền tảng nên chỉ quản trị nền tảng được xem và điều khiển. */
@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class JobController {
  record Run(UUID id, String trigger, String status, int attempt, Instant createdAt, Instant finishedAt, String message) {}

  record JobView(String name, String description, String cron, boolean enabled, Instant nextRunAt, Run last) {}

  record SyncView(long synced, long pending, long error) {}

  record Change(Boolean enabled, @Size(max = 60) String cron) {}

  private final JobEngine engine;
  private final JdbcClient jdbc;
  private final Audit audit;
  private final CurrentUser me;

  JobController(JobEngine engine, JdbcClient jdbc, Audit audit, CurrentUser me) {
    this.engine = engine;
    this.jdbc = jdbc;
    this.audit = audit;
    this.me = me;
  }

  @GetMapping("/jobs")
  List<JobView> list() {
    return jdbc.sql("select name, cron, enabled, next_run_at from scheduled_job")
        .query((rs, n) -> new JobView(rs.getString(1), "", rs.getString(2), rs.getBoolean(3),
            rs.getTimestamp(4).toInstant(), null))
        .list()
        .stream()
        .filter(j -> engine.jobs().containsKey(j.name()))
        .map(j -> new JobView(j.name(), engine.jobs().get(j.name()).description(), j.cron(), j.enabled(), j.nextRunAt(),
            runs(j.name(), 1).stream().findFirst().orElse(null)))
        .sorted(Comparator.comparing(JobView::name))
        .toList();
  }

  @GetMapping("/jobs/{name}/runs")
  List<Run> history(@PathVariable String name) {
    require(name);
    return runs(name, 20);
  }

  @PatchMapping("/jobs/{name}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  @Transactional
  public void change(@PathVariable String name, @Valid @RequestBody Change body) {
    require(name);
    if (body.cron() != null) {
      try {
        jdbc.sql("update scheduled_job set cron = ?, next_run_at = ? where name = ?")
            .params(body.cron(), JobEngine.next(body.cron()), name)
            .update();
      } catch (IllegalArgumentException | NullPointerException e) {
        throw ApiException.bad("Biểu thức cron không hợp lệ (6 trường: giây phút giờ ngày tháng thứ).");
      }
    }
    if (body.enabled() != null) {
      String cron = jdbc.sql("select cron from scheduled_job where name = ?").param(name).query(String.class).single();
      // Bật lại thì tính từ bây giờ, không chạy bù lượt đã lỡ.
      jdbc.sql("update scheduled_job set enabled = ?, next_run_at = ? where name = ?")
          .params(body.enabled(), JobEngine.next(cron), name)
          .update();
    }
    audit.log(null, me.id(), "job_change", name + " enabled=" + body.enabled() + " cron=" + body.cron());
  }

  @PostMapping("/jobs/{name}/run")
  @ResponseStatus(HttpStatus.ACCEPTED)
  @Transactional
  public void runNow(@PathVariable String name) {
    require(name);
    if (engine.enqueue(name, "MANUAL") == null) throw ApiException.conflict("Job đang chờ hoặc đang chạy.");
    audit.log(null, me.id(), "job_run", name);
  }

  @GetMapping("/sync")
  SyncView sync() {
    return jdbc.sql("select count(*) filter (where sync_status = 'SYNCED'), count(*) filter (where sync_status = 'PENDING'),"
            + " count(*) filter (where sync_status = 'ERROR') from users")
        .query((rs, n) -> new SyncView(rs.getLong(1), rs.getLong(2), rs.getLong(3)))
        .single();
  }

  private void require(String name) {
    if (!engine.jobs().containsKey(name)) throw ApiException.notFound();
  }

  private List<Run> runs(String name, int limit) {
    return jdbc.sql("select id, trigger_type, status, attempt, created_at, finished_at, message from job_run"
            + " where job_name = ? order by created_at desc limit ?")
        .params(name, limit)
        .query((rs, n) -> {
          var finished = rs.getObject(6, OffsetDateTime.class);
          return new Run(rs.getObject(1, UUID.class), rs.getString(2), rs.getString(3), rs.getInt(4),
              rs.getObject(5, OffsetDateTime.class).toInstant(), finished == null ? null : finished.toInstant(), rs.getString(7));
        })
        .list();
  }
}

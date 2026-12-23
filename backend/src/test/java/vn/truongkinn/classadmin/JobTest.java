package vn.truongkinn.classadmin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Duration;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;

class JobTest extends IntegrationTest {
  @Autowired JdbcClient jdbc;

  private String last(String job) {
    return jdbc.sql("select status || ':' || attempt from job_run where job_name = ? order by created_at desc limit 1")
        .param(job).query(String.class).optional().orElse("");
  }

  private void runNow(String job) throws Exception {
    mvc.perform(post("/api/admin/jobs/" + job + "/run").header("Authorization", "Bearer " + token("admin")))
        .andExpect(status().isAccepted());
  }

  @Test
  void chiQuanTriDuocDieuKhien() throws Exception {
    String owner = "Bearer " + token("chulop");
    mvc.perform(get("/api/admin/jobs").header("Authorization", owner)).andExpect(status().isForbidden());
    mvc.perform(post("/api/admin/jobs/outbox-cleanup/run").header("Authorization", owner)).andExpect(status().isForbidden());
    mvc.perform(get("/api/admin/sync").header("Authorization", owner)).andExpect(status().isForbidden());
    String admin = "Bearer " + token("admin");
    mvc.perform(get("/api/admin/jobs").header("Authorization", admin)).andExpect(status().isOk());
    mvc.perform(patch("/api/admin/jobs/outbox-cleanup").header("Authorization", admin)
        .contentType(MediaType.APPLICATION_JSON).content("{\"cron\":\"sai\"}")).andExpect(status().isBadRequest());
    mvc.perform(post("/api/admin/jobs/khong-co/run").header("Authorization", admin)).andExpect(status().isNotFound());
  }

  @Test
  void chayQuaKafkaVaGhiKetQua() throws Exception {
    runNow("outbox-cleanup");
    await().atMost(Duration.ofSeconds(30)).until(() -> last("outbox-cleanup").startsWith("SUCCEEDED"));
  }

  @Test
  void loiThiThuLaiRoiDanhDauChet() throws Exception {
    runNow("test-broken");
    await().atMost(Duration.ofSeconds(30)).until(() -> last("test-broken").equals("RETRY:1"));
    jdbc.sql("update job_run set not_before = now() where job_name = 'test-broken'").update();
    await().atMost(Duration.ofSeconds(30)).until(() -> last("test-broken").equals("DEAD:2"));
    assertThat(jdbc.sql("select count(*) from outbox where topic = 'classadmin.jobs.alerts'").query(Long.class).single())
        .isPositive();
  }

  @Test
  void phatHienLuotTreo() {
    jdbc.sql("update scheduled_job set enabled = false where name = 'payment-expire'").update();
    await().atMost(Duration.ofSeconds(30)).until(() -> jdbc.sql(
        "select count(*) from job_run where job_name = 'payment-expire' and status in ('QUEUED','RUNNING','RETRY')")
        .query(Long.class).single() == 0);
    UUID id = UUID.randomUUID();
    jdbc.sql("insert into job_run(id, job_name, trigger_type, status, started_at, heartbeat_at)"
        + " values (?, 'payment-expire', 'MANUAL', 'RUNNING', now() - interval '3 minutes', now() - interval '2 minutes')")
        .param(id).update();
    await().atMost(Duration.ofSeconds(30)).until(() -> jdbc.sql("select status from job_run where id = ?")
        .param(id).query(String.class).single().matches("RETRY|QUEUED|SUCCEEDED"));
  }
}

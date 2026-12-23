package vn.truongkinn.classadmin.jobs;

import java.time.Duration;

/** Một việc định kỳ. run() phải chạy lại được mà không gây hại, vì supervisor có thể thử lại. */
public interface Job {
  String name();

  String description();

  /** Cron 6 trường của Spring, giờ Việt Nam. */
  String defaultCron();

  default boolean enabledByDefault() {
    return true;
  }

  default int maxAttempts() {
    return 3;
  }

  default Duration timeout() {
    return Duration.ofMinutes(5);
  }

  /** Trả về tóm tắt kết quả để hiện cho quản trị. */
  String run();
}

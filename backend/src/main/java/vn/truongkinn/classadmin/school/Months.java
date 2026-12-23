package vn.truongkinn.classadmin.school;

import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;

/** "Hôm nay" và "tháng này" tính theo giờ Việt Nam. */
public final class Months {
  public static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

  private Months() {}

  public static LocalDate today() {
    return LocalDate.now(ZONE);
  }

  public static String current() {
    return YearMonth.now(ZONE).toString();
  }
}

package vn.truongkinn.classadmin.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.util.UUID;

@Entity
@Table(name = "classes")
public class ClassRoom extends TenantEntity {
  @Column(name = "name")
  private String name = "";

  @Column(name = "days")
  private String days = "";

  @Column(name = "start_time")
  private String startTime = "";

  @Column(name = "teacher_id")
  private UUID teacherId;

  public String getName() {
    return name;
  }

  public void setName(String name) {
    this.name = name;
  }

  public String getDays() {
    return days;
  }

  public void setDays(String days) {
    this.days = days;
  }

  public String getStartTime() {
    return startTime;
  }

  public void setStartTime(String startTime) {
    this.startTime = startTime;
  }

  public UUID getTeacherId() {
    return teacherId;
  }

  public void setTeacherId(UUID teacherId) {
    this.teacherId = teacherId;
  }
}

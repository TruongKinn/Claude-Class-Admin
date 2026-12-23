package vn.truongkinn.classadmin.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.util.UUID;

@Entity
@Table(name = "slots")
public class Slot extends TenantEntity {
  @Column(name = "class_id")
  private UUID classId;

  @Column(name = "day")
  private String day = "";

  @Column(name = "start_time")
  private String startTime = "";

  @Column(name = "room")
  private String room = "";

  @Enumerated(EnumType.STRING)
  @Column(name = "status")
  private SlotStatus status = SlotStatus.NORMAL;

  public UUID getClassId() {
    return classId;
  }

  public void setClassId(UUID classId) {
    this.classId = classId;
  }

  public String getDay() {
    return day;
  }

  public void setDay(String day) {
    this.day = day;
  }

  public String getStartTime() {
    return startTime;
  }

  public void setStartTime(String startTime) {
    this.startTime = startTime;
  }

  public String getRoom() {
    return room;
  }

  public void setRoom(String room) {
    this.room = room;
  }

  public SlotStatus getStatus() {
    return status;
  }

  public void setStatus(SlotStatus status) {
    this.status = status;
  }
}

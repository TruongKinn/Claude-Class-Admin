package vn.truongkinn.classadmin.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.util.UUID;

@Entity
@Table(name = "session_adjustments")
public class SessionAdjustment extends TenantEntity {
  @Column(name = "student_id")
  private UUID studentId;

  @Column(name = "month")
  private String month = "";

  @Column(name = "sessions")
  private int sessions;

  @Column(name = "absent")
  private int absent;

  public UUID getStudentId() {
    return studentId;
  }

  public void setStudentId(UUID studentId) {
    this.studentId = studentId;
  }

  public String getMonth() {
    return month;
  }

  public void setMonth(String month) {
    this.month = month;
  }

  public int getSessions() {
    return sessions;
  }

  public void setSessions(int sessions) {
    this.sessions = sessions;
  }

  public int getAbsent() {
    return absent;
  }

  public void setAbsent(int absent) {
    this.absent = absent;
  }
}

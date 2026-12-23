package vn.truongkinn.classadmin.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "payroll")
public class Payroll extends TenantEntity {
  @Column(name = "staff_id")
  private UUID staffId;

  @Column(name = "month")
  private String month = "";

  @Column(name = "sessions")
  private int sessions;

  @Column(name = "paid_at")
  private Instant paidAt;

  public UUID getStaffId() {
    return staffId;
  }

  public void setStaffId(UUID staffId) {
    this.staffId = staffId;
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

  public Instant getPaidAt() {
    return paidAt;
  }

  public void setPaidAt(Instant paidAt) {
    this.paidAt = paidAt;
  }
}

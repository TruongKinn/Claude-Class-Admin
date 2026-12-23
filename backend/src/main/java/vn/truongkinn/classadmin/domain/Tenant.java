package vn.truongkinn.classadmin.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "tenants")
public class Tenant extends BaseEntity {
  @Column(name = "name")
  private String name = "";

  @Enumerated(EnumType.STRING)
  @Column(name = "plan")
  private Plan plan = Plan.FREE;

  @Column(name = "pro_until")
  private Instant proUntil;

  @Column(name = "trial_used")
  private boolean trialUsed;

  @Column(name = "active")
  private boolean active = true;

  @Column(name = "price_per_session")
  private long pricePerSession = 150_000;

  @Column(name = "created_at")
  private Instant createdAt = Instant.now();

  public String getName() {
    return name;
  }

  public void setName(String name) {
    this.name = name;
  }

  public Plan getPlan() {
    return plan;
  }

  public void setPlan(Plan plan) {
    this.plan = plan;
  }

  public Instant getProUntil() {
    return proUntil;
  }

  public void setProUntil(Instant proUntil) {
    this.proUntil = proUntil;
  }

  public boolean isTrialUsed() {
    return trialUsed;
  }

  public void setTrialUsed(boolean trialUsed) {
    this.trialUsed = trialUsed;
  }

  public boolean isActive() {
    return active;
  }

  public void setActive(boolean active) {
    this.active = active;
  }

  public long getPricePerSession() {
    return pricePerSession;
  }

  public void setPricePerSession(long pricePerSession) {
    this.pricePerSession = pricePerSession;
  }

  public Instant getCreatedAt() {
    return createdAt;
  }

  public void setCreatedAt(Instant createdAt) {
    this.createdAt = createdAt;
  }
}

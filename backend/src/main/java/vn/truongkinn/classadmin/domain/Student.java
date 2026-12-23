package vn.truongkinn.classadmin.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "students")
public class Student extends TenantEntity {
  @Column(name = "class_id")
  private UUID classId;

  @Column(name = "user_id")
  private UUID userId;

  @Column(name = "parent_user_id")
  private UUID parentUserId;

  @Column(name = "name")
  private String name = "";

  @Column(name = "note")
  private String note = "";

  @Column(name = "discount")
  private boolean discount;

  @Column(name = "removed_at")
  private Instant removedAt;

  @Version
  @Column(name = "version")
  private long version;

  public UUID getClassId() {
    return classId;
  }

  public void setClassId(UUID classId) {
    this.classId = classId;
  }

  public UUID getUserId() {
    return userId;
  }

  public void setUserId(UUID userId) {
    this.userId = userId;
  }

  public UUID getParentUserId() {
    return parentUserId;
  }

  public void setParentUserId(UUID parentUserId) {
    this.parentUserId = parentUserId;
  }

  public String getName() {
    return name;
  }

  public void setName(String name) {
    this.name = name;
  }

  public String getNote() {
    return note;
  }

  public void setNote(String note) {
    this.note = note;
  }

  public boolean isDiscount() {
    return discount;
  }

  public void setDiscount(boolean discount) {
    this.discount = discount;
  }

  public Instant getRemovedAt() {
    return removedAt;
  }

  public void setRemovedAt(Instant removedAt) {
    this.removedAt = removedAt;
  }

  public long getVersion() {
    return version;
  }

  public void setVersion(long version) {
    this.version = version;
  }
}

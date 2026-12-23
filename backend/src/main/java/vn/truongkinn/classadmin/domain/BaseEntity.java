package vn.truongkinn.classadmin.domain;

import jakarta.persistence.Id;
import jakarta.persistence.MappedSuperclass;
import java.util.UUID;

/** Khóa UUID sinh ở ứng dụng. */
@MappedSuperclass
public abstract class BaseEntity {
  @Id private UUID id = UUID.randomUUID();

  public UUID getId() {
    return id;
  }

  public void setId(UUID id) {
    this.id = id;
  }
}

package vn.truongkinn.classadmin.domain;

import jakarta.persistence.Column;
import jakarta.persistence.MappedSuperclass;
import java.util.UUID;

/** Mọi bản ghi thuộc một trung tâm. Truy vấn luôn phải lọc theo tenantId. */
@MappedSuperclass
public abstract class TenantEntity extends BaseEntity {
  @Column(name = "tenant_id", nullable = false, updatable = false)
  private UUID tenantId;

  public UUID getTenantId() {
    return tenantId;
  }

  public void setTenantId(UUID tenantId) {
    this.tenantId = tenantId;
  }
}

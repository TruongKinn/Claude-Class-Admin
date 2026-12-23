package vn.truongkinn.classadmin.repo;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.truongkinn.classadmin.domain.PaymentOrder;

public interface PaymentOrderRepository extends JpaRepository<PaymentOrder, UUID> {
  List<PaymentOrder> findByTenantId(UUID tenantId);

  Optional<PaymentOrder> findByIdAndTenantId(UUID id, UUID tenantId);

  Optional<PaymentOrder> findByCreatedByAndIdempotencyKey(UUID createdBy, String idempotencyKey);

  List<PaymentOrder> findTop50ByTenantIdOrderByCreatedAtDesc(UUID tenantId);

  @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
  @org.springframework.data.jpa.repository.Query("select o from PaymentOrder o where o.id = :id")
  Optional<PaymentOrder> lockById(@org.springframework.data.repository.query.Param("id") UUID id);
}

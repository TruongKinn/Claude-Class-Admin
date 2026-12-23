package vn.truongkinn.classadmin.repo;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.truongkinn.classadmin.domain.SessionAdjustment;

public interface SessionAdjustmentRepository extends JpaRepository<SessionAdjustment, UUID> {
  List<SessionAdjustment> findByTenantId(UUID tenantId);

  Optional<SessionAdjustment> findByIdAndTenantId(UUID id, UUID tenantId);

  List<SessionAdjustment> findByTenantIdAndMonth(UUID tenantId, String month);
}

package vn.truongkinn.classadmin.repo;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.truongkinn.classadmin.domain.Slot;

public interface SlotRepository extends JpaRepository<Slot, UUID> {
  List<Slot> findByTenantId(UUID tenantId);

  Optional<Slot> findByIdAndTenantId(UUID id, UUID tenantId);
}

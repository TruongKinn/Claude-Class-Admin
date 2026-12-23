package vn.truongkinn.classadmin.repo;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.truongkinn.classadmin.domain.Staff;

public interface StaffRepository extends JpaRepository<Staff, UUID> {
  List<Staff> findByTenantId(UUID tenantId);

  Optional<Staff> findByIdAndTenantId(UUID id, UUID tenantId);

  Optional<Staff> findByTenantIdAndUserId(UUID tenantId, UUID userId);
}

package vn.truongkinn.classadmin.repo;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.truongkinn.classadmin.domain.Lead;

public interface LeadRepository extends JpaRepository<Lead, UUID> {
  List<Lead> findByTenantId(UUID tenantId);

  Optional<Lead> findByIdAndTenantId(UUID id, UUID tenantId);
}

package vn.truongkinn.classadmin.repo;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.truongkinn.classadmin.domain.LeaveRequest;

public interface LeaveRequestRepository extends JpaRepository<LeaveRequest, UUID> {
  List<LeaveRequest> findByTenantId(UUID tenantId);

  Optional<LeaveRequest> findByIdAndTenantId(UUID id, UUID tenantId);

  List<LeaveRequest> findByTenantIdOrderByCreatedAtDesc(UUID tenantId);
}

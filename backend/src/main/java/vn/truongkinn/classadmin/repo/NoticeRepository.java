package vn.truongkinn.classadmin.repo;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.truongkinn.classadmin.domain.Notice;

public interface NoticeRepository extends JpaRepository<Notice, UUID> {
  List<Notice> findByTenantId(UUID tenantId);

  Optional<Notice> findByIdAndTenantId(UUID id, UUID tenantId);

  List<Notice> findTop100ByTenantIdOrderByCreatedAtDesc(UUID tenantId);

  boolean existsByEventId(UUID eventId);
}

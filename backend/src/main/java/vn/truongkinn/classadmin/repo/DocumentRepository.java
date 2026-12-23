package vn.truongkinn.classadmin.repo;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.truongkinn.classadmin.domain.Document;

public interface DocumentRepository extends JpaRepository<Document, UUID> {
  List<Document> findByTenantId(UUID tenantId);

  Optional<Document> findByIdAndTenantId(UUID id, UUID tenantId);
}

package vn.truongkinn.classadmin.repo;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.truongkinn.classadmin.domain.Mark;

public interface MarkRepository extends JpaRepository<Mark, UUID> {
  List<Mark> findByTenantId(UUID tenantId);

  Optional<Mark> findByIdAndTenantId(UUID id, UUID tenantId);

  List<Mark> findByTenantIdAndMonth(UUID tenantId, String month);

  Optional<Mark> findByStudentIdAndMonth(UUID studentId, String month);
}

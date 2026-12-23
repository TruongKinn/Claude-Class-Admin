package vn.truongkinn.classadmin.repo;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.truongkinn.classadmin.domain.Homework;

public interface HomeworkRepository extends JpaRepository<Homework, UUID> {
  List<Homework> findByTenantId(UUID tenantId);

  Optional<Homework> findByIdAndTenantId(UUID id, UUID tenantId);

  List<Homework> findByTenantIdAndClassId(UUID tenantId, UUID classId);
}

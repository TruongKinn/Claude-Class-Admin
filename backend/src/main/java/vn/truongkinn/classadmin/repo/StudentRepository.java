package vn.truongkinn.classadmin.repo;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.truongkinn.classadmin.domain.Student;

public interface StudentRepository extends JpaRepository<Student, UUID> {
  List<Student> findByTenantId(UUID tenantId);

  Optional<Student> findByIdAndTenantId(UUID id, UUID tenantId);

  List<Student> findByTenantIdAndRemovedAtIsNull(UUID tenantId);

  List<Student> findByTenantIdAndClassIdAndRemovedAtIsNull(UUID tenantId, UUID classId);

  List<Student> findByTenantIdAndParentUserIdAndRemovedAtIsNull(UUID tenantId, UUID parentUserId);

  Optional<Student> findByTenantIdAndUserIdAndRemovedAtIsNull(UUID tenantId, UUID userId);
}

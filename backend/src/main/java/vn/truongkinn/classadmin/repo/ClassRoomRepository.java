package vn.truongkinn.classadmin.repo;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.truongkinn.classadmin.domain.ClassRoom;

public interface ClassRoomRepository extends JpaRepository<ClassRoom, UUID> {
  List<ClassRoom> findByTenantId(UUID tenantId);

  Optional<ClassRoom> findByIdAndTenantId(UUID id, UUID tenantId);

  long countByTenantId(UUID tenantId);

  List<ClassRoom> findByTenantIdAndTeacherId(UUID tenantId, UUID teacherId);
}

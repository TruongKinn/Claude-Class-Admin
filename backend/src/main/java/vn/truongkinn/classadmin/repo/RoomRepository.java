package vn.truongkinn.classadmin.repo;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.truongkinn.classadmin.domain.Room;

public interface RoomRepository extends JpaRepository<Room, UUID> {
  List<Room> findByTenantId(UUID tenantId);

  Optional<Room> findByIdAndTenantId(UUID id, UUID tenantId);
}

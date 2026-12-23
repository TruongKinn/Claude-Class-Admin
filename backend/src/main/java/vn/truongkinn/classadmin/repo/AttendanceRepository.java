package vn.truongkinn.classadmin.repo;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.truongkinn.classadmin.domain.Attendance;

public interface AttendanceRepository extends JpaRepository<Attendance, UUID> {
  List<Attendance> findByTenantId(UUID tenantId);

  Optional<Attendance> findByIdAndTenantId(UUID id, UUID tenantId);

  List<Attendance> findByTenantIdAndClassIdAndDay(UUID tenantId, UUID classId, java.time.LocalDate day);

  List<Attendance> findByTenantIdAndDayBetween(UUID tenantId, java.time.LocalDate from, java.time.LocalDate to);
}

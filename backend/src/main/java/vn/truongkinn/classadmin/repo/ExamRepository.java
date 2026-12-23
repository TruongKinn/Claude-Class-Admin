package vn.truongkinn.classadmin.repo;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.truongkinn.classadmin.domain.Exam;

public interface ExamRepository extends JpaRepository<Exam, UUID> {
  List<Exam> findByTenantId(UUID tenantId);

  Optional<Exam> findByIdAndTenantId(UUID id, UUID tenantId);
}

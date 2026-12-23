package vn.truongkinn.classadmin.repo;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.truongkinn.classadmin.domain.Submission;

public interface SubmissionRepository extends JpaRepository<Submission, UUID> {
  List<Submission> findByTenantId(UUID tenantId);

  Optional<Submission> findByIdAndTenantId(UUID id, UUID tenantId);

  List<Submission> findByTenantIdAndHomeworkId(UUID tenantId, UUID homeworkId);

  List<Submission> findByTenantIdAndStudentId(UUID tenantId, UUID studentId);

  List<Submission> findByTenantIdAndStudentIdIn(UUID tenantId, java.util.Collection<UUID> studentIds);
}

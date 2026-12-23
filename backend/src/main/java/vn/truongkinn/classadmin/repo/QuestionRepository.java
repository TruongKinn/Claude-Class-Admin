package vn.truongkinn.classadmin.repo;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.truongkinn.classadmin.domain.Question;

public interface QuestionRepository extends JpaRepository<Question, UUID> {
  List<Question> findByTenantId(UUID tenantId);

  Optional<Question> findByIdAndTenantId(UUID id, UUID tenantId);
}

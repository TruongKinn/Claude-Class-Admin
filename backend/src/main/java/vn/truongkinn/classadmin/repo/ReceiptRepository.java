package vn.truongkinn.classadmin.repo;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.truongkinn.classadmin.domain.Receipt;

public interface ReceiptRepository extends JpaRepository<Receipt, UUID> {
  List<Receipt> findByTenantId(UUID tenantId);

  Optional<Receipt> findByIdAndTenantId(UUID id, UUID tenantId);

  List<Receipt> findByTenantIdAndMonthAndCancelledAtIsNull(UUID tenantId, String month);

  List<Receipt> findByStudentIdAndMonthAndCancelledAtIsNullOrderByCreatedAtDesc(UUID studentId, String month);
}

package vn.truongkinn.classadmin.repo;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.truongkinn.classadmin.domain.Payroll;

public interface PayrollRepository extends JpaRepository<Payroll, UUID> {
  List<Payroll> findByTenantId(UUID tenantId);

  Optional<Payroll> findByIdAndTenantId(UUID id, UUID tenantId);

  List<Payroll> findByTenantIdAndMonth(UUID tenantId, String month);
}

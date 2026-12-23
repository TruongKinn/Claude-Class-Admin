package vn.truongkinn.classadmin.repo;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.truongkinn.classadmin.domain.Expense;

public interface ExpenseRepository extends JpaRepository<Expense, UUID> {
  List<Expense> findByTenantId(UUID tenantId);

  Optional<Expense> findByIdAndTenantId(UUID id, UUID tenantId);

  List<Expense> findByTenantIdAndMonth(UUID tenantId, String month);
}

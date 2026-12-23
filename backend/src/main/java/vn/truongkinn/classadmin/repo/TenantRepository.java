package vn.truongkinn.classadmin.repo;

import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.truongkinn.classadmin.domain.Tenant;

public interface TenantRepository extends JpaRepository<Tenant, UUID> {

}

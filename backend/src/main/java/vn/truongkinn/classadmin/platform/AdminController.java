package vn.truongkinn.classadmin.platform;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.truongkinn.classadmin.auth.AccountCreator;
import vn.truongkinn.classadmin.domain.Plan;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {
  record NewTenant(
      @NotBlank @Size(max = 120) String name,
      @NotNull @Pattern(regexp = AccountCreator.USERNAME_PATTERN) String ownerUsername,
      @NotBlank @Size(min = 8, max = 72) String ownerPassword,
      @NotBlank @Size(max = 120) String ownerName) {}

  record Change(@Pattern(regexp = "FREE|PRO") String plan, Boolean active) {}

  private final AdminService service;

  AdminController(AdminService service) {
    this.service = service;
  }

  @GetMapping("/tenants")
  List<AdminService.Row> tenants() {
    return service.list();
  }

  @PostMapping("/tenants")
  @ResponseStatus(HttpStatus.CREATED)
  AdminService.Row create(@Valid @RequestBody NewTenant body) {
    return service.create(body.name(), body.ownerName(), body.ownerUsername(), body.ownerPassword());
  }

  @PatchMapping("/tenants/{id}")
  AdminService.Row update(@PathVariable UUID id, @Valid @RequestBody Change body) {
    return service.update(id, body.plan() == null ? null : Plan.valueOf(body.plan()), body.active());
  }

  @GetMapping("/summary")
  AdminService.Summary summary() {
    return service.summary();
  }
}

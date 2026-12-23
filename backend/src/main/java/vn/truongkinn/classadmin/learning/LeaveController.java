package vn.truongkinn.classadmin.learning;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/leaves")
public class LeaveController {
  record NewLeave(@NotNull UUID studentId, @NotNull LocalDate date, @NotBlank @Size(max = 500) String reason) {}

  record Decision(@NotNull Boolean approve) {}

  private final LeaveService service;

  public LeaveController(LeaveService service) {
    this.service = service;
  }

  @GetMapping
  @PreAuthorize("hasAnyRole('OWNER','TEACHER','PARENT')")
  List<LeaveService.LeaveView> list() {
    return service.list();
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  @PreAuthorize("hasRole('PARENT')")
  LeaveService.LeaveView create(@Valid @RequestBody NewLeave body) {
    return service.create(body.studentId(), body.date(), body.reason());
  }

  @PostMapping("/{id}/decide")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  @PreAuthorize("hasAnyRole('OWNER','TEACHER')")
  void decide(@PathVariable UUID id, @Valid @RequestBody Decision body) {
    service.decide(id, body.approve());
  }
}

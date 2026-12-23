package vn.truongkinn.classadmin.auth;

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
import vn.truongkinn.classadmin.domain.Role;

@RestController
@RequestMapping("/api/users")
@PreAuthorize("hasRole('OWNER')")
public class UserController {
  record NewUser(
      @NotNull @Pattern(regexp = AccountCreator.USERNAME_PATTERN) String username,
      @NotBlank @Size(min = 8, max = 72) String password,
      @NotBlank @Size(max = 120) String fullName,
      @NotNull @Pattern(regexp = "TEACHER|PARENT|STUDENT") String role,
      UUID staffId,
      @Size(max = 20) List<@NotNull UUID> studentIds) {}

  record Change(Boolean active, @Size(min = 8, max = 72) String password) {}

  private final UserService service;

  UserController(UserService service) {
    this.service = service;
  }

  @GetMapping
  List<UserService.Account> list() {
    return service.list();
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  UserService.Account create(@Valid @RequestBody NewUser body) {
    return service.create(
        body.username(), body.password(), body.fullName(), Role.valueOf(body.role()), body.staffId(), body.studentIds());
  }

  @PatchMapping("/{id}")
  UserService.Account update(@PathVariable UUID id, @Valid @RequestBody Change body) {
    return service.update(id, body.active(), body.password());
  }
}

package vn.truongkinn.classadmin.auth;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Đăng ký công khai. Đường dẫn /api/auth/register nằm trong nhóm giới hạn chặt của RateLimitFilter. */
@RestController
public class RegisterController {
  record Register(
      @NotBlank @Size(max = 120) String centerName,
      @NotBlank @Size(max = 120) String fullName,
      @NotNull @Pattern(regexp = AccountCreator.USERNAME_PATTERN) String username,
      @NotBlank @Size(min = 8, max = 72) String password) {}

  record Registered(String username) {}

  private final AccountCreator accounts;

  RegisterController(AccountCreator accounts) {
    this.accounts = accounts;
  }

  @PostMapping("/api/auth/register")
  @ResponseStatus(HttpStatus.CREATED)
  @PreAuthorize("permitAll()")
  Registered register(@Valid @RequestBody Register body) {
    accounts.createCenter(body.centerName(), body.fullName(), body.username(), body.password(), null);
    return new Registered(body.username());
  }
}

package vn.truongkinn.classadmin.auth;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.truongkinn.classadmin.common.ApiException;
import vn.truongkinn.classadmin.repo.UserRepository;
import vn.truongkinn.classadmin.security.CurrentUser;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
  record Login(@NotBlank @Size(max = 60) String username, @NotBlank @Size(max = 72) String password) {}

  record Refresh(@NotBlank @Size(max = 100) String refreshToken) {}

  record Password(@NotBlank @Size(max = 72) String current, @NotBlank @Size(min = 8, max = 72) String next) {}

  private final AuthService auth;
  private final UserRepository users;
  private final CurrentUser me;

  AuthController(AuthService auth, UserRepository users, CurrentUser me) {
    this.auth = auth;
    this.users = users;
    this.me = me;
  }

  @PostMapping("/login")
  AuthService.Tokens login(@Valid @RequestBody Login body) {
    return auth.login(body.username(), body.password());
  }

  @PostMapping("/refresh")
  AuthService.Tokens refresh(@Valid @RequestBody Refresh body) {
    return auth.refresh(body.refreshToken());
  }

  @PostMapping("/logout")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void logout(@Valid @RequestBody Refresh body) {
    auth.logout(body.refreshToken());
  }

  @GetMapping("/me")
  AuthService.Profile me() {
    return auth.profile(users.findById(me.id()).orElseThrow(ApiException::forbidden));
  }

  @PostMapping("/password")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void password(@Valid @RequestBody Password body) {
    auth.changePassword(me.id(), body.current(), body.next());
  }
}

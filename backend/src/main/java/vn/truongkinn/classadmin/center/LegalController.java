package vn.truongkinn.classadmin.center;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Hồ sơ dạy thêm. */
@RestController
@RequestMapping("/api/legal")
public class LegalController {
  private final LegalService service;

  public LegalController(LegalService service) {
    this.service = service;
  }

  @GetMapping
  @PreAuthorize("hasRole('OWNER')")
  LegalService.Profile get() {
    return service.get();
  }

  @PutMapping
  @PreAuthorize("hasRole('OWNER')")
  LegalService.Profile update(@Valid @RequestBody LegalService.Update body) {
    return service.update(body);
  }

  @PostMapping("/register")
  @PreAuthorize("hasRole('OWNER')")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void register() {
    service.register();
  }

  @PostMapping("/publish")
  @PreAuthorize("hasRole('OWNER')")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void publish(@Valid @RequestBody LegalService.Publish body) {
    service.publish(body.signature());
  }

  @PostMapping("/report03")
  @PreAuthorize("hasRole('TEACHER')")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void sendReport(@Valid @RequestBody LegalService.Report body) {
    service.sendReport(body.relation());
  }

  @GetMapping("/report03")
  @PreAuthorize("hasRole('TEACHER')")
  LegalService.ReportView report() {
    return service.report();
  }
}

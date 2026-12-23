package vn.truongkinn.classadmin.platform;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/tenant")
public class TenantController {
  /** Bỏ trống trường nào thì giữ nguyên trường đó; tên nếu gửi phải có ít nhất một ký tự. */
  record Change(
      @Size(max = 120) @Pattern(regexp = "(?s).*\\S.*") String name,
      @Min(1000) @Max(10_000_000) Long pricePerSession) {}

  private final TenantService service;

  TenantController(TenantService service) {
    this.service = service;
  }

  @GetMapping
  @PreAuthorize("hasAnyRole('OWNER','TEACHER','PARENT','STUDENT')")
  TenantService.TenantView get() {
    return service.get();
  }

  @PostMapping("/trial")
  @PreAuthorize("hasRole('OWNER')")
  TenantService.TenantView trial() {
    return service.startTrial();
  }

  @PatchMapping
  @PreAuthorize("hasRole('OWNER')")
  TenantService.TenantView update(@Valid @RequestBody Change body) {
    return service.update(body.name(), body.pricePerSession());
  }
}

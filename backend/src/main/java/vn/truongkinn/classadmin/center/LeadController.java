package vn.truongkinn.classadmin.center;

import jakarta.validation.Valid;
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
@RequestMapping("/api/leads")
@PreAuthorize("hasRole('OWNER')")
public class LeadController {
  private final LeadService service;

  public LeadController(LeadService service) {
    this.service = service;
  }

  @GetMapping
  List<LeadService.View> list() {
    return service.list();
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  LeadService.View create(@Valid @RequestBody LeadService.Create body) {
    return service.create(body);
  }

  @PostMapping("/{id}/advance")
  LeadService.View advance(
      @PathVariable UUID id, @RequestBody(required = false) LeadService.Advance body) {
    return service.advance(id, body == null ? null : body.classId());
  }
}

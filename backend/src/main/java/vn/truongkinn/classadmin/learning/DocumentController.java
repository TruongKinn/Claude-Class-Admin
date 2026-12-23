package vn.truongkinn.classadmin.learning;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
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
@RequestMapping("/api/documents")
public class DocumentController {
  record NewDocument(@NotBlank @Size(max = 200) String name) {}

  private final DocumentService service;

  public DocumentController(DocumentService service) {
    this.service = service;
  }

  @GetMapping
  @PreAuthorize("hasAnyRole('OWNER','TEACHER','PARENT','STUDENT')")
  List<DocumentService.DocumentView> list() {
    return service.list();
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  @PreAuthorize("hasAnyRole('OWNER','TEACHER')")
  DocumentService.DocumentView create(@Valid @RequestBody NewDocument body) {
    return service.create(body.name());
  }

  @PostMapping("/{id}/toggle")
  @PreAuthorize("hasAnyRole('OWNER','TEACHER')")
  DocumentService.DocumentView toggle(@PathVariable UUID id) {
    return service.toggle(id);
  }
}

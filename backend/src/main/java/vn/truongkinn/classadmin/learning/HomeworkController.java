package vn.truongkinn.classadmin.learning;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/homeworks")
public class HomeworkController {
  record NewHomework(@NotNull UUID classId, @NotBlank @Size(max = 200) String title, @NotNull LocalDate due) {}

  record Answer(@NotBlank @Size(max = 4000) String answer) {}

  record Score(@NotNull @Min(0) @Max(10) Integer score) {}

  private final HomeworkService service;

  public HomeworkController(HomeworkService service) {
    this.service = service;
  }

  @GetMapping
  @PreAuthorize("hasAnyRole('OWNER','TEACHER','PARENT','STUDENT')")
  List<HomeworkService.HomeworkView> list() {
    return service.list();
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  @PreAuthorize("hasAnyRole('OWNER','TEACHER')")
  HomeworkService.HomeworkView create(@Valid @RequestBody NewHomework body) {
    return service.create(body.classId(), body.title(), body.due());
  }

  /** 201 khi nộp lần đầu, 200 khi nộp lại. */
  @PostMapping("/{id}/submission")
  @PreAuthorize("hasRole('STUDENT')")
  ResponseEntity<HomeworkService.SubmissionView> submit(
      @PathVariable UUID id, @Valid @RequestBody Answer body) {
    var result = service.submit(id, body.answer());
    return ResponseEntity.status(result.created() ? HttpStatus.CREATED : HttpStatus.OK)
        .body(result.submission());
  }

  @PutMapping("/{id}/submissions/{studentId}/score")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  @PreAuthorize("hasAnyRole('OWNER','TEACHER')")
  void score(@PathVariable UUID id, @PathVariable UUID studentId, @Valid @RequestBody Score body) {
    service.score(id, studentId, body.score());
  }
}

package vn.truongkinn.classadmin.learning;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/marks")
public class MarkController {
  private static final String MONTH = "^$|^[0-9]{4}-(0[1-9]|1[0-2])$";

  record NewMark(@NotNull @Min(0) @Max(10) Integer score, @Pattern(regexp = MONTH) String month) {}

  private final MarkService service;

  public MarkController(MarkService service) {
    this.service = service;
  }

  @GetMapping
  @PreAuthorize("hasAnyRole('OWNER','TEACHER','PARENT','STUDENT')")
  List<MarkService.MarkView> list(
      @RequestParam(required = false) @Pattern(regexp = MONTH) String month) {
    return service.list(month);
  }

  @PutMapping("/{studentId}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  @PreAuthorize("hasAnyRole('OWNER','TEACHER')")
  void set(@PathVariable UUID studentId, @Valid @RequestBody NewMark body) {
    service.set(studentId, body.score(), body.month());
  }
}

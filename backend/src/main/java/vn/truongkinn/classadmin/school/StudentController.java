package vn.truongkinn.classadmin.school;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/students")
public class StudentController {
  public record CreateRequest(@NotNull UUID classId, @NotBlank @Size(max = 120) String name) {}

  public record NoteRequest(@NotNull @Size(max = 1000) String note) {}

  private final StudentService students;

  public StudentController(StudentService students) {
    this.students = students;
  }

  @GetMapping
  @PreAuthorize("hasAnyRole('OWNER','TEACHER','PARENT','STUDENT')")
  public List<StudentService.StudentView> list(@RequestParam(required = false) UUID classId) {
    return students.list(classId);
  }

  @GetMapping("/{id}")
  @PreAuthorize("hasAnyRole('OWNER','TEACHER','PARENT','STUDENT')")
  public StudentService.StudentView get(@PathVariable UUID id) {
    return students.get(id);
  }

  @PostMapping
  @PreAuthorize("hasRole('OWNER')")
  @ResponseStatus(HttpStatus.CREATED)
  public StudentService.StudentView create(@Valid @RequestBody CreateRequest r) {
    return students.create(r.classId(), r.name());
  }

  @DeleteMapping("/{id}")
  @PreAuthorize("hasRole('OWNER')")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void remove(@PathVariable UUID id) {
    students.remove(id);
  }

  @PutMapping("/{id}/note")
  @PreAuthorize("hasAnyRole('OWNER','TEACHER')")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void note(@PathVariable UUID id, @Valid @RequestBody NoteRequest r) {
    students.note(id, r.note());
  }

  @PostMapping("/{id}/discount")
  @PreAuthorize("hasRole('OWNER')")
  public StudentService.StudentView discount(@PathVariable UUID id) {
    return students.toggleDiscount(id);
  }
}

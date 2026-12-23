package vn.truongkinn.classadmin.school;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.format.annotation.DateTimeFormat;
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
@RequestMapping("/api/classes")
public class ClassController {
  public record ClassRequest(
      @NotBlank @Size(max = 120) String name,
      @NotEmpty @Size(max = 7) List<@NotNull String> days,
      @NotNull @Pattern(regexp = "([01]\\d|2[0-3]):[0-5]\\d") String time,
      UUID teacherId) {}

  public record AttendanceRequest(LocalDate date, @NotNull @Size(max = 500) List<@NotNull UUID> absentStudentIds) {}

  private final ClassService classes;
  private final AttendanceService attendance;

  public ClassController(ClassService classes, AttendanceService attendance) {
    this.classes = classes;
    this.attendance = attendance;
  }

  @GetMapping
  @PreAuthorize("hasAnyRole('OWNER','TEACHER','PARENT','STUDENT')")
  public List<ClassService.ClassView> list() {
    return classes.list();
  }

  @PostMapping
  @PreAuthorize("hasRole('OWNER')")
  @ResponseStatus(HttpStatus.CREATED)
  public ClassService.ClassView create(@Valid @RequestBody ClassRequest r) {
    return classes.create(r.name(), r.days(), r.time(), r.teacherId());
  }

  @PutMapping("/{id}")
  @PreAuthorize("hasRole('OWNER')")
  public ClassService.ClassView update(@PathVariable UUID id, @Valid @RequestBody ClassRequest r) {
    return classes.update(id, r.name(), r.days(), r.time(), r.teacherId());
  }

  @DeleteMapping("/{id}")
  @PreAuthorize("hasRole('OWNER')")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void delete(@PathVariable UUID id) {
    classes.delete(id);
  }

  @GetMapping("/{id}/attendance")
  @PreAuthorize("hasAnyRole('OWNER','TEACHER')")
  public AttendanceService.Sheet attendance(
      @PathVariable UUID id,
      @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
    return attendance.sheet(id, date);
  }

  @PutMapping("/{id}/attendance")
  @PreAuthorize("hasAnyRole('OWNER','TEACHER')")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void save(@PathVariable UUID id, @Valid @RequestBody AttendanceRequest r) {
    attendance.save(id, r.date(), r.absentStudentIds());
  }
}

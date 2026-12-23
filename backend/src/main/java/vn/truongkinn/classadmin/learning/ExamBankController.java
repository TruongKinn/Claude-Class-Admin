package vn.truongkinn.classadmin.learning;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.truongkinn.classadmin.domain.Level;

@RestController
@RequestMapping("/api")
public class ExamBankController {
  record NewQuestion(@NotBlank @Size(max = 2000) String body, Level level) {}

  private final ExamBankService service;

  public ExamBankController(ExamBankService service) {
    this.service = service;
  }

  @GetMapping("/questions")
  @PreAuthorize("hasAnyRole('OWNER','TEACHER')")
  List<ExamBankService.QuestionView> questions() {
    return service.questions();
  }

  @PostMapping("/questions")
  @ResponseStatus(HttpStatus.CREATED)
  @PreAuthorize("hasAnyRole('OWNER','TEACHER')")
  ExamBankService.QuestionView addQuestion(@Valid @RequestBody NewQuestion body) {
    return service.addQuestion(body.body(), body.level());
  }

  @DeleteMapping("/questions/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  @PreAuthorize("hasAnyRole('OWNER','TEACHER')")
  void deleteQuestion(@PathVariable UUID id) {
    service.deleteQuestion(id);
  }

  @GetMapping("/exams")
  @PreAuthorize("hasAnyRole('OWNER','TEACHER')")
  List<ExamBankService.ExamView> exams() {
    return service.exams();
  }

  @PostMapping("/exams")
  @ResponseStatus(HttpStatus.CREATED)
  @PreAuthorize("hasRole('OWNER')")
  ExamBankService.ExamView createExam() {
    return service.createExam();
  }

  @PostMapping("/exams/{id}/toggle")
  @PreAuthorize("hasRole('OWNER')")
  ExamBankService.ExamView toggle(@PathVariable UUID id) {
    return service.toggle(id);
  }

  @GetMapping("/exams/open")
  @PreAuthorize("hasRole('STUDENT')")
  List<ExamBankService.ExamView> openExams() {
    return service.openExams();
  }
}

package vn.truongkinn.classadmin.school;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Client chỉ gửi tháng; số tiền và số buổi do server tính. */
@RestController
@RequestMapping("/api")
public class FeeController {
  public record MonthRequest(String month) {}

  private final TuitionService tuition;

  public FeeController(TuitionService tuition) {
    this.tuition = tuition;
  }

  @GetMapping("/fees/summary")
  @PreAuthorize("hasRole('OWNER')")
  public TuitionService.Summary summary(@RequestParam(required = false) String month) {
    return tuition.summary(month);
  }

  @PostMapping("/fees/{studentId}/collect")
  @PreAuthorize("hasRole('OWNER')")
  public TuitionService.Collected collect(
      @PathVariable UUID studentId, @RequestBody(required = false) MonthRequest r) {
    return tuition.collect(studentId, month(r));
  }

  @PostMapping("/fees/{studentId}/undo")
  @PreAuthorize("hasRole('OWNER')")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void undo(@PathVariable UUID studentId, @RequestBody(required = false) MonthRequest r) {
    tuition.undo(studentId, month(r));
  }

  @PostMapping("/fees/{studentId}/report")
  @PreAuthorize("hasRole('PARENT')")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void report(@PathVariable UUID studentId, @RequestBody(required = false) MonthRequest r) {
    tuition.report(studentId, month(r));
  }

  @PostMapping("/fees/{studentId}/remind")
  @PreAuthorize("hasRole('OWNER')")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void remind(@PathVariable UUID studentId) {
    tuition.remind(studentId);
  }

  @PostMapping("/fees/remind-all")
  @PreAuthorize("hasRole('OWNER')")
  public Map<String, Integer> remindAll() {
    return Map.of("count", tuition.remindAll());
  }

  @GetMapping("/fees/risk")
  @PreAuthorize("hasRole('OWNER')")
  public List<TuitionService.Risk> risk() {
    return tuition.risk();
  }

  @GetMapping("/reports/revenue")
  @PreAuthorize("hasRole('OWNER')")
  public List<TuitionService.Revenue> revenue(@RequestParam(required = false) String month) {
    return tuition.revenue(month);
  }

  private static String month(MonthRequest r) {
    return r == null ? null : r.month();
  }
}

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

/** Thời khóa biểu và phòng học. */
@RestController
@RequestMapping("/api")
public class ScheduleController {
  private final ScheduleService service;

  public ScheduleController(ScheduleService service) {
    this.service = service;
  }

  @GetMapping("/slots")
  @PreAuthorize("hasAnyRole('OWNER','TEACHER','PARENT','STUDENT')")
  List<ScheduleService.SlotView> slots() {
    return service.slots();
  }

  @PostMapping("/slots")
  @PreAuthorize("hasRole('OWNER')")
  @ResponseStatus(HttpStatus.CREATED)
  ScheduleService.SlotView addSlot(@Valid @RequestBody ScheduleService.NewSlot body) {
    return service.addSlot(body);
  }

  @PostMapping("/slots/{id}/off")
  @PreAuthorize("hasRole('OWNER')")
  ScheduleService.SlotView off(@PathVariable UUID id) {
    return service.off(id);
  }

  @PostMapping("/slots/{id}/makeup")
  @PreAuthorize("hasRole('OWNER')")
  ScheduleService.SlotView makeup(@PathVariable UUID id) {
    return service.makeup(id);
  }

  @GetMapping("/rooms")
  @PreAuthorize("hasRole('OWNER')")
  List<ScheduleService.RoomView> rooms() {
    return service.rooms();
  }

  @PostMapping("/rooms")
  @PreAuthorize("hasRole('OWNER')")
  @ResponseStatus(HttpStatus.CREATED)
  ScheduleService.RoomView addRoom(@Valid @RequestBody ScheduleService.NewRoom body) {
    return service.addRoom(body);
  }
}

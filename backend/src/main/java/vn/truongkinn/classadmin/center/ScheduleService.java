package vn.truongkinn.classadmin.center;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.truongkinn.classadmin.common.ApiException;
import vn.truongkinn.classadmin.common.Audit;
import vn.truongkinn.classadmin.common.Outbox;
import vn.truongkinn.classadmin.domain.ClassRoom;
import vn.truongkinn.classadmin.domain.Room;
import vn.truongkinn.classadmin.domain.Slot;
import vn.truongkinn.classadmin.domain.SlotStatus;
import vn.truongkinn.classadmin.repo.RoomRepository;
import vn.truongkinn.classadmin.repo.SlotRepository;
import vn.truongkinn.classadmin.security.Access;
import vn.truongkinn.classadmin.security.CurrentUser;

@Service
@Transactional
public class ScheduleService {
  private static final List<String> DAYS = List.of("T2", "T3", "T4", "T5", "T6", "T7", "CN");

  public record NewSlot(
      @NotNull UUID classId,
      @NotNull @Pattern(regexp = "T[2-7]|CN") String day,
      @NotNull @Pattern(regexp = "([01]\\d|2[0-3]):[0-5]\\d") String time,
      @NotBlank @Size(max = 60) String room) {}

  public record SlotView(
      UUID id, UUID classId, String className, String day, String time, String room, SlotStatus status) {}

  public record NewRoom(
      @NotBlank @Size(max = 60) String name, @NotNull @Min(1) @Max(10000) Integer capacity) {}

  public record RoomView(UUID id, String name, int capacity) {
    static RoomView of(Room r) {
      return new RoomView(r.getId(), r.getName(), r.getCapacity());
    }
  }

  private final SlotRepository slots;
  private final RoomRepository rooms;
  private final Access access;
  private final CurrentUser me;
  private final Audit audit;
  private final Outbox outbox;
  private final JdbcClient jdbc;

  public ScheduleService(
      SlotRepository slots,
      RoomRepository rooms,
      Access access,
      CurrentUser me,
      Audit audit,
      Outbox outbox,
      JdbcClient jdbc) {
    this.slots = slots;
    this.rooms = rooms;
    this.access = access;
    this.me = me;
    this.audit = audit;
    this.outbox = outbox;
    this.jdbc = jdbc;
  }

  @Transactional(readOnly = true)
  public List<SlotView> slots() {
    Map<UUID, String> names =
        access.visibleClasses().stream()
            .collect(Collectors.toMap(ClassRoom::getId, ClassRoom::getName));
    return slots.findByTenantId(me.tenantId()).stream()
        .filter(s -> names.containsKey(s.getClassId()))
        .sorted(Comparator.<Slot>comparingInt(s -> DAYS.indexOf(s.getDay())).thenComparing(Slot::getStartTime))
        .map(s -> view(s, names.get(s.getClassId())))
        .toList();
  }

  public SlotView addSlot(NewSlot in) {
    ClassRoom c = access.requireClass(in.classId());
    String room = in.room().trim();
    requireFree(in.day(), in.time(), room);
    Slot s = new Slot();
    s.setTenantId(me.tenantId());
    s.setClassId(c.getId());
    s.setDay(in.day());
    s.setStartTime(in.time());
    s.setRoom(room);
    return view(slots.save(s), c.getName());
  }

  public SlotView off(UUID id) {
    Slot s = lock(id);
    if (s.getStatus() == SlotStatus.OFF) throw ApiException.conflict("Buổi này đã báo nghỉ.");
    ClassRoom c = access.requireClass(s.getClassId());
    s.setStatus(SlotStatus.OFF);
    outbox.notice(me.tenantId(), null, c.getId(),
        "Lớp " + c.getName() + " nghỉ buổi " + s.getDay() + " " + s.getStartTime() + ".");
    audit.log(me.tenantId(), me.id(), "SLOT_OFF", id.toString());
    return view(s, c.getName());
  }

  public SlotView makeup(UUID id) {
    Slot s = lock(id);
    if (s.getStatus() == SlotStatus.MAKEUP) throw ApiException.conflict("Buổi này đã xếp học bù.");
    ClassRoom c = access.requireClass(s.getClassId());
    if (!s.getDay().equals("CN")) requireFree("CN", s.getStartTime(), s.getRoom());
    s.setDay("CN");
    s.setStatus(SlotStatus.MAKEUP);
    outbox.notice(me.tenantId(), null, c.getId(),
        "Lớp " + c.getName() + " học bù Chủ nhật " + s.getStartTime() + ", " + s.getRoom() + ".");
    audit.log(me.tenantId(), me.id(), "SLOT_MAKEUP", id.toString());
    return view(s, c.getName());
  }

  @Transactional(readOnly = true)
  public List<RoomView> rooms() {
    return rooms.findByTenantId(me.tenantId()).stream()
        .sorted(Comparator.comparing(Room::getName))
        .map(RoomView::of)
        .toList();
  }

  public RoomView addRoom(NewRoom in) {
    String name = in.name().trim();
    if (rooms.findByTenantId(me.tenantId()).stream().anyMatch(r -> r.getName().equalsIgnoreCase(name)))
      throw ApiException.conflict("Đã có phòng tên này.");
    Room r = new Room();
    r.setTenantId(me.tenantId());
    r.setName(name);
    r.setCapacity(in.capacity());
    return RoomView.of(rooms.save(r));
  }

  private void requireFree(String day, String time, String room) {
    boolean taken =
        slots.findByTenantId(me.tenantId()).stream()
            .anyMatch(s -> s.getDay().equals(day) && s.getStartTime().equals(time) && s.getRoom().equals(room));
    if (taken) throw ApiException.conflict("Trùng phòng: đã có lớp vào giờ này.");
  }

  /** Khóa dòng để bấm hai lần không gửi hai thông báo. */
  private Slot lock(UUID id) {
    jdbc.sql("select id from slots where id = ? and tenant_id = ? for update")
        .params(id, me.tenantId())
        .query(UUID.class)
        .optional()
        .orElseThrow(ApiException::notFound);
    return slots.findByIdAndTenantId(id, me.tenantId()).orElseThrow(ApiException::notFound);
  }

  private static SlotView view(Slot s, String className) {
    return new SlotView(
        s.getId(), s.getClassId(), className, s.getDay(), s.getStartTime(), s.getRoom(), s.getStatus());
  }
}

package vn.truongkinn.classadmin.learning;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.truongkinn.classadmin.common.ApiException;
import vn.truongkinn.classadmin.common.Outbox;
import vn.truongkinn.classadmin.domain.ClassRoom;
import vn.truongkinn.classadmin.domain.Homework;
import vn.truongkinn.classadmin.domain.Student;
import vn.truongkinn.classadmin.repo.HomeworkRepository;
import vn.truongkinn.classadmin.repo.SubmissionRepository;
import vn.truongkinn.classadmin.school.Months;
import vn.truongkinn.classadmin.security.Access;
import vn.truongkinn.classadmin.security.CurrentUser;

@Service
public class HomeworkService {
  public record SubmissionView(UUID studentId, String answer, Integer score) {}

  public record HomeworkView(
      UUID id, UUID classId, String title, LocalDate due, List<SubmissionView> submissions) {}

  public record Submitted(SubmissionView submission, boolean created) {}

  private final HomeworkRepository homeworks;
  private final SubmissionRepository submissions;
  private final JdbcClient jdbc;
  private final Access access;
  private final CurrentUser me;
  private final Outbox outbox;

  public HomeworkService(
      HomeworkRepository homeworks,
      SubmissionRepository submissions,
      JdbcClient jdbc,
      Access access,
      CurrentUser me,
      Outbox outbox) {
    this.homeworks = homeworks;
    this.submissions = submissions;
    this.jdbc = jdbc;
    this.access = access;
    this.me = me;
    this.outbox = outbox;
  }

  /** Bài của các lớp được thấy; bài nộp chỉ của học sinh được thấy. */
  @Transactional(readOnly = true)
  public List<HomeworkView> list() {
    UUID tenant = me.tenantId();
    var classIds = access.visibleClasses().stream().map(ClassRoom::getId).collect(Collectors.toSet());
    var studentIds = access.visibleStudents().stream().map(Student::getId).toList();
    var subs =
        submissions.findByTenantIdAndStudentIdIn(tenant, studentIds).stream()
            .collect(Collectors.groupingBy(s -> s.getHomeworkId()));
    return homeworks.findByTenantId(tenant).stream()
        .filter(h -> classIds.contains(h.getClassId()))
        .sorted(Comparator.comparing(Homework::getDue).reversed().thenComparing(Homework::getTitle))
        .map(
            h ->
                new HomeworkView(
                    h.getId(),
                    h.getClassId(),
                    h.getTitle(),
                    h.getDue(),
                    subs.getOrDefault(h.getId(), List.of()).stream()
                        .map(s -> new SubmissionView(s.getStudentId(), s.getAnswer(), s.getScore()))
                        .toList()))
        .toList();
  }

  @Transactional
  public HomeworkView create(UUID classId, String title, LocalDate due) {
    ClassRoom c = access.requireClass(classId);
    LocalDate today = Months.today();
    if (due.isBefore(today) || due.isAfter(today.plusYears(1))) {
      throw ApiException.bad("Hạn nộp phải từ hôm nay đến một năm tới.");
    }
    Homework h = new Homework();
    h.setTenantId(me.tenantId());
    h.setClassId(c.getId());
    h.setTitle(title.strip());
    h.setDue(due);
    homeworks.save(h);
    outbox.notice(
        h.getTenantId(),
        null,
        c.getId(),
        "Bài tập mới: " + h.getTitle() + " (hạn " + due.format(DateTimeFormatter.ofPattern("dd/MM")) + ").");
    return new HomeworkView(h.getId(), h.getClassId(), h.getTitle(), h.getDue(), List.of());
  }

  @Transactional
  public Submitted submit(UUID homeworkId, String answer) {
    Student s = access.visibleStudents().stream().findFirst().orElseThrow(ApiException::notFound);
    Homework h = require(homeworkId);
    if (!h.getClassId().equals(s.getClassId())) throw ApiException.notFound();
    boolean existed =
        jdbc.sql("select count(*) from submissions where homework_id = ? and student_id = ?")
                .params(homeworkId, s.getId())
                .query(Long.class)
                .single()
            > 0;
    // Một câu lệnh: không ghi đè bài đã chấm kể cả khi giáo viên chấm cùng lúc.
    int rows =
        jdbc.sql(
                "insert into submissions(id, tenant_id, homework_id, student_id, answer) values (?, ?, ?, ?, ?) "
                    + "on conflict (homework_id, student_id) do update set answer = excluded.answer "
                    + "where submissions.score is null")
            .params(UUID.randomUUID(), h.getTenantId(), homeworkId, s.getId(), answer)
            .update();
    if (rows == 0) throw ApiException.conflict("Bài đã được chấm, không nộp lại được.");
    return new Submitted(new SubmissionView(s.getId(), answer, null), !existed);
  }

  @Transactional
  public void score(UUID homeworkId, UUID studentId, int score) {
    Homework h = require(homeworkId);
    access.requireClass(h.getClassId());
    Student s = access.requireStudent(studentId);
    int rows =
        jdbc.sql("update submissions set score = ? where tenant_id = ? and homework_id = ? and student_id = ?")
            .params(score, h.getTenantId(), homeworkId, s.getId())
            .update();
    if (rows == 0) throw ApiException.notFound();
    outbox.notice(
        h.getTenantId(), s.getId(), null, "Bài \"" + h.getTitle() + "\" được chấm " + score + " điểm.");
  }

  private Homework require(UUID id) {
    return homeworks.findByIdAndTenantId(id, me.tenantId()).orElseThrow(ApiException::notFound);
  }
}

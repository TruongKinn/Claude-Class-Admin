package vn.truongkinn.classadmin.learning;

import java.util.Comparator;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.truongkinn.classadmin.common.ApiException;
import vn.truongkinn.classadmin.common.Audit;
import vn.truongkinn.classadmin.domain.Exam;
import vn.truongkinn.classadmin.domain.Level;
import vn.truongkinn.classadmin.domain.Question;
import vn.truongkinn.classadmin.repo.ExamRepository;
import vn.truongkinn.classadmin.repo.QuestionRepository;
import vn.truongkinn.classadmin.security.Access;
import vn.truongkinn.classadmin.security.CurrentUser;

/** Ngân hàng câu hỏi và đề thi (gói Pro, trừ việc học sinh xem đề đang mở). */
@Service
public class ExamBankService {
  public record QuestionView(UUID id, String body, Level level) {}

  public record ExamView(UUID id, String name, int questionCount, boolean open) {}

  private final QuestionRepository questions;
  private final ExamRepository exams;
  private final Access access;
  private final CurrentUser me;
  private final Audit audit;

  public ExamBankService(
      QuestionRepository questions, ExamRepository exams, Access access, CurrentUser me, Audit audit) {
    this.questions = questions;
    this.exams = exams;
    this.access = access;
    this.me = me;
    this.audit = audit;
  }

  @Transactional(readOnly = true)
  public List<QuestionView> questions() {
    access.requirePro();
    return questions.findByTenantId(me.tenantId()).stream()
        .sorted(Comparator.comparing(Question::getBody))
        .map(q -> new QuestionView(q.getId(), q.getBody(), q.getLevel()))
        .toList();
  }

  @Transactional
  public QuestionView addQuestion(String body, Level level) {
    access.requirePro();
    Question q = new Question();
    q.setTenantId(me.tenantId());
    q.setBody(body.strip());
    if (level != null) q.setLevel(level);
    questions.save(q);
    return new QuestionView(q.getId(), q.getBody(), q.getLevel());
  }

  @Transactional
  public void deleteQuestion(UUID id) {
    access.requirePro();
    Question q =
        questions.findByIdAndTenantId(id, me.tenantId()).orElseThrow(ApiException::notFound);
    questions.delete(q);
    audit.log(me.tenantId(), me.id(), "QUESTION_DELETE", id.toString());
  }

  @Transactional(readOnly = true)
  public List<ExamView> exams() {
    access.requirePro();
    return exams.findByTenantId(me.tenantId()).stream()
        .sorted(Comparator.comparing(Exam::getName))
        .map(ExamBankService::view)
        .toList();
  }

  /** Đề mới gồm toàn bộ câu trong ngân hàng. */
  @Transactional
  public ExamView createExam() {
    access.requirePro();
    int count = questions.findByTenantId(me.tenantId()).size();
    if (count == 0) throw ApiException.bad("Ngân hàng chưa có câu hỏi nào.");
    Exam e = new Exam();
    e.setTenantId(me.tenantId());
    e.setName("Đề số " + (exams.findByTenantId(me.tenantId()).size() + 1));
    e.setQuestionCount(count);
    exams.save(e);
    return view(e);
  }

  @Transactional
  public ExamView toggle(UUID id) {
    access.requirePro();
    Exam e = exams.findByIdAndTenantId(id, me.tenantId()).orElseThrow(ApiException::notFound);
    e.setOpen(!e.isOpen());
    return view(e);
  }

  @Transactional(readOnly = true)
  public List<ExamView> openExams() {
    return exams.findByTenantId(me.tenantId()).stream()
        .filter(Exam::isOpen)
        .sorted(Comparator.comparing(Exam::getName))
        .map(ExamBankService::view)
        .toList();
  }

  private static ExamView view(Exam e) {
    return new ExamView(e.getId(), e.getName(), e.getQuestionCount(), e.isOpen());
  }
}

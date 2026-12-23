package vn.truongkinn.classadmin.center;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.time.YearMonth;
import java.time.format.DateTimeParseException;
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
import vn.truongkinn.classadmin.domain.Expense;
import vn.truongkinn.classadmin.domain.Payroll;
import vn.truongkinn.classadmin.domain.Staff;
import vn.truongkinn.classadmin.domain.Student;
import vn.truongkinn.classadmin.repo.ExpenseRepository;
import vn.truongkinn.classadmin.repo.PayrollRepository;
import vn.truongkinn.classadmin.repo.StaffRepository;
import vn.truongkinn.classadmin.repo.StudentRepository;
import vn.truongkinn.classadmin.school.FeeService;
import vn.truongkinn.classadmin.school.Months;
import vn.truongkinn.classadmin.security.Access;
import vn.truongkinn.classadmin.security.CurrentUser;

@Service
@Transactional
public class FinanceService {
  public static final long PAY_PER_SESSION = 200_000;

  public record Bill(
      UUID studentId, String name, String code, long amount, boolean discount, String status) {}

  public record Sent(int count) {}

  public record Pay(UUID id, UUID staffId, String name, int sessions, long amount, boolean paid) {}

  public record NewExpense(
      @NotBlank @Size(max = 200) String name,
      @NotNull @Positive @Max(1_000_000_000_000L) Long amount,
      String month) {}

  public record ExpenseView(UUID id, String name, long amount) {
    static ExpenseView of(Expense e) {
      return new ExpenseView(e.getId(), e.getName(), e.getAmount());
    }
  }

  public record Cashflow(long income, long expense, long balance, List<ExpenseView> expenses) {}

  private final StudentRepository students;
  private final StaffRepository staff;
  private final PayrollRepository payrolls;
  private final ExpenseRepository expenses;
  private final FeeService fees;
  private final Access access;
  private final CurrentUser me;
  private final Audit audit;
  private final Outbox outbox;
  private final JdbcClient jdbc;

  public FinanceService(
      StudentRepository students,
      StaffRepository staff,
      PayrollRepository payrolls,
      ExpenseRepository expenses,
      FeeService fees,
      Access access,
      CurrentUser me,
      Audit audit,
      Outbox outbox,
      JdbcClient jdbc) {
    this.students = students;
    this.staff = staff;
    this.payrolls = payrolls;
    this.expenses = expenses;
    this.fees = fees;
    this.access = access;
    this.me = me;
    this.audit = audit;
    this.outbox = outbox;
    this.jdbc = jdbc;
  }

  @Transactional(readOnly = true)
  public List<Bill> bills(String month) {
    String m = month(month);
    List<Student> list = students.findByTenantIdAndRemovedAtIsNull(me.tenantId());
    Map<UUID, FeeService.Balance> balances = fees.balances(me.tenantId(), list, m);
    return list.stream()
        .sorted(Comparator.comparing(Student::getName))
        .map(s -> {
          var b = balances.get(s.getId());
          String code = "HD" + m.replace("-", "") + "-" + s.getId().toString().substring(0, 8).toUpperCase();
          return new Bill(s.getId(), s.getName(), code, b.fee(), s.isDiscount(), b.status());
        })
        .toList();
  }

  /** Chỉ gửi cho học sinh còn nợ trong tháng. */
  public Sent send(String month) {
    String m = month(month);
    List<Student> list = students.findByTenantIdAndRemovedAtIsNull(me.tenantId());
    Map<UUID, FeeService.Balance> balances = fees.balances(me.tenantId(), list, m);
    YearMonth ym = YearMonth.parse(m);
    int count = 0;
    for (Student s : list) {
      long due = balances.get(s.getId()).due();
      if (due <= 0) continue;
      outbox.notice(me.tenantId(), s.getId(), null,
          "Đã có hóa đơn học phí tháng " + ym.getMonthValue() + "/" + ym.getYear() + " của " + s.getName()
              + ": còn " + String.format("%,d", due).replace(',', '.') + " đ.");
      count++;
    }
    audit.log(me.tenantId(), me.id(), "BILLS_SEND", m + ":" + count);
    return new Sent(count);
  }

  public List<Pay> payroll(String month) {
    access.requirePro();
    String m = month(month);
    refresh(m);
    Map<UUID, String> names =
        staff.findByTenantId(me.tenantId()).stream()
            .collect(Collectors.toMap(Staff::getId, Staff::getName));
    return payrolls.findByTenantIdAndMonth(me.tenantId(), m).stream()
        .map(p -> new Pay(p.getId(), p.getStaffId(), names.getOrDefault(p.getStaffId(), ""),
            p.getSessions(), p.getSessions() * PAY_PER_SESSION, p.getPaidAt() != null))
        .sorted(Comparator.comparing(Pay::name))
        .toList();
  }

  /**
   * Số buổi dạy = số buổi đã điểm danh của các lớp người đó đang dạy. Bảng lương đã trả thì giữ
   * nguyên; người chưa có buổi điểm danh thì giữ số đang có (dữ liệu chuyển từ trước).
   */
  private void refresh(String month) {
    YearMonth ym = YearMonth.parse(month);
    jdbc.sql(
            """
            insert into payroll(id, tenant_id, staff_id, month, sessions)
            select gen_random_uuid(), c.tenant_id, c.teacher_id, ?, count(distinct (a.class_id, a.day))
            from attendance a join classes c on c.id = a.class_id and c.tenant_id = a.tenant_id
            where a.tenant_id = ? and a.day between ? and ? and c.teacher_id is not null
            group by c.tenant_id, c.teacher_id
            on conflict (staff_id, month) do update set sessions = excluded.sessions
            where payroll.paid_at is null
            """)
        .params(month, me.tenantId(), ym.atDay(1), ym.atEndOfMonth())
        .update();
  }

  public void pay(UUID id) {
    access.requirePro();
    int updated =
        jdbc.sql("update payroll set paid_at = now() where id = ? and tenant_id = ? and paid_at is null")
            .params(id, me.tenantId())
            .update();
    if (updated == 0) {
      payrolls.findByIdAndTenantId(id, me.tenantId()).orElseThrow(ApiException::notFound);
      throw ApiException.conflict("Lương này đã trả rồi.");
    }
    audit.log(me.tenantId(), me.id(), "PAYROLL_PAY", id.toString());
  }

  @Transactional(readOnly = true)
  public Cashflow cashflow(String month) {
    access.requirePro();
    String m = month(month);
    long income =
        jdbc.sql("select coalesce(sum(amount), 0)::bigint from receipts where tenant_id = ? and month = ? and cancelled_at is null")
            .params(me.tenantId(), m)
            .query(Long.class)
            .single();
    List<Expense> list = expenses.findByTenantIdAndMonth(me.tenantId(), m);
    // Chi gồm các khoản đã ghi và lương đã trả.
    long salary =
        payrolls.findByTenantIdAndMonth(me.tenantId(), m).stream()
            .filter((Payroll p) -> p.getPaidAt() != null)
            .mapToLong(p -> p.getSessions() * PAY_PER_SESSION)
            .sum();
    long expense = salary + list.stream().mapToLong(Expense::getAmount).sum();
    return new Cashflow(income, expense, income - expense,
        list.stream().sorted(Comparator.comparing(Expense::getName)).map(ExpenseView::of).toList());
  }

  public ExpenseView addExpense(NewExpense in) {
    access.requirePro();
    Expense e = new Expense();
    e.setTenantId(me.tenantId());
    e.setMonth(month(in.month()));
    e.setName(in.name().trim());
    e.setAmount(in.amount());
    expenses.save(e);
    audit.log(me.tenantId(), me.id(), "EXPENSE_ADD", e.getId().toString());
    return ExpenseView.of(e);
  }

  private static String month(String month) {
    if (month == null || month.isBlank()) return Months.current();
    if (!month.matches("\\d{4}-\\d{2}")) throw ApiException.bad("Tháng phải có dạng yyyy-MM.");
    try {
      return YearMonth.parse(month).toString();
    } catch (DateTimeParseException e) {
      throw ApiException.bad("Tháng phải có dạng yyyy-MM.");
    }
  }
}

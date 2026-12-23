import { TenantStore } from '../core/tenant.store';
import { Action } from '../core/action';
import { Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { CenterStore, Legal, Staff } from '../core/center.store';
import { I18n, Params, TPipe } from '../core/i18n/i18n';
import { ClassRoom, formatMoney, formatSchedule, today } from '../core/models';
import { SchoolStore } from '../core/school.store';
import { Theme } from '../core/theme';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';

export interface LegalPart {
  title: string;
  body: string;
}
export interface LegalCheck {
  name: string;
  note: string;
  params?: Params;
  ok: boolean;
}

const GAP = '[chưa điền]';

export const teacherComplete = (t: Staff): boolean => !!(t.level && t.major && t.unit);

export interface LegalData {
  legal: Legal | null;
  classes: ClassRoom[];
  staff: Staff[];
  price: number;
}

export const legalData = (
  school: SchoolStore,
  center: CenterStore,
  tenant: TenantStore,
): LegalData => ({
  legal: center.legal.value(),
  classes: school.classes.value(),
  staff: center.staff.value(),
  price: tenant.price(),
});

/** Nội dung tờ công khai (biểu mẫu chính thức nên luôn là tiếng Việt). */
export function legalParts({ legal, classes, staff, price }: LegalData): LegalPart[] {
  const lines = <T>(list: readonly T[], line: (item: T, i: number) => string) =>
    list.map(line).join('\n');
  return [
    {
      title: 'Cơ sở',
      body: `Địa chỉ: ${legal?.address || GAP}\nĐiện thoại: ${legal?.phone || GAP}`,
    },
    {
      title: '1. Môn học và thời lượng',
      body: lines(
        classes,
        (c) => `${c.name}: ${c.days.length} buổi mỗi tuần, ${legal?.minutes ?? 90} phút mỗi buổi`,
      ),
    },
    { title: '2. Địa điểm tổ chức', body: legal?.place || GAP },
    { title: '3. Hình thức tổ chức', body: legal?.mode || GAP },
    {
      title: '4. Thời khóa biểu',
      body: lines(classes, (c) => `${c.name}: ${formatSchedule(c)}, ${c.teacherName ?? GAP}`),
    },
    {
      title: '5. Danh sách người dạy',
      body: lines(
        staff,
        (t, i) =>
          `${i + 1}. ${t.name}\n    Trình độ: ${t.level || GAP}\n    Chuyên ngành: ${t.major || GAP}\n    Đơn vị công tác: ${t.unit || GAP}`,
      ),
    },
    {
      title: '6. Mức thu tiền học thêm',
      body: `${formatMoney(price)} mỗi học sinh mỗi buổi`,
    },
  ];
}

/** Bảy mục kiểm tra và tình trạng trang công khai. */
export function legalStatus(data: LegalData) {
  const { legal, classes, staff, price } = data;
  const lacking = staff.filter((t) => !teacherComplete(t)).length;
  const checks: LegalCheck[] = [
    { name: 'Đăng ký kinh doanh', note: 'Bắt buộc trước khi tuyển sinh', ok: !!legal?.registered },
    {
      name: 'Địa chỉ và điện thoại',
      note: 'Phần đầu của mẫu',
      ok: !!(legal?.address && legal.phone),
    },
    {
      name: 'Môn học, thời lượng',
      note: 'Tự lấy từ lịch lớp',
      ok: classes.every((c) => c.days.length > 0),
    },
    { name: 'Địa điểm, hình thức', note: 'Mục 2 và 3', ok: !!(legal?.place && legal.mode) },
    { name: 'Thời khóa biểu', note: 'Tự lấy từ lớp học', ok: classes.every((c) => !!c.teacherId) },
    {
      name: 'Danh sách người dạy',
      note: lacking ? '{n} giáo viên thiếu thông tin' : 'Đã đủ thông tin',
      params: { n: lacking },
      ok: lacking === 0,
    },
    {
      name: 'Mức thu học phí',
      note: '{n} mỗi buổi',
      params: { n: formatMoney(price) },
      ok: price > 0,
    },
  ];
  const parts = legalParts(data);
  const signature = JSON.stringify(parts);
  const published = legal?.published ?? '';
  return {
    checks,
    ready: checks.filter((c) => c.ok).length,
    parts,
    signature,
    published: !!published,
    stale: !!published && published !== signature,
  };
}

/** Tờ giấy công khai theo Mẫu số 02, dùng cho trang này và khung xem trước. */
@Component({
  selector: 'app-legal-paper',
  imports: [TPipe],
  template: `
    @if (theme.appearance().lang === 'en') {
      <p class="sub">{{ 'Mẫu công khai là biểu mẫu chính thức nên giữ tiếng Việt.' | t }}</p>
    }
    <article class="paper" lang="vi">
      <header>
        <h2>Công khai thông tin về tuyển sinh các khóa học thêm năm {{ year }}</h2>
        <p>{{ tenant.name() }}</p>
      </header>
      @for (part of parts(); track part.title) {
        <section>
          <h3>{{ part.title }}</h3>
          <p class="body">{{ part.body }}</p>
        </section>
      }
    </article>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .paper {
      line-height: 1.6;
    }
    header {
      text-align: center;
    }
    h2 {
      font-family: inherit;
      font-size: 15px;
      font-weight: 800;
    }
    h3 {
      font-size: 13px;
    }
    .body {
      white-space: pre-line;
    }
  `,
})
export class LegalPaper {
  private readonly school = inject(SchoolStore);
  private readonly center = inject(CenterStore);
  protected readonly tenant = inject(TenantStore);
  protected readonly theme = inject(Theme);
  protected readonly year = today().slice(0, 4);
  protected readonly parts = computed(() =>
    legalParts(legalData(this.school, this.center, this.tenant)),
  );

  constructor() {
    void this.school.classes.reload();
    void this.center.staff.reload();
    void this.center.legal.reload();
  }
}

@Component({
  selector: 'app-legal-doc',
  imports: [PageHeader, LegalPaper, TPipe],
  template: `
    <app-page-header heading="Bản công khai" [sub]="sub()" back="/owner/legal">
      <button type="button" class="btn primary" [disabled]="action.busy()" (click)="publish()">
        {{ publishLabel() | t }}{{ tenant.pro() ? '' : ' (Pro)' }}
      </button>
      <button type="button" class="btn" (click)="print()">
        {{ 'In bảng niêm yết' | t }}{{ tenant.pro() ? '' : ' (Pro)' }}
      </button>
    </app-page-header>
    <div class="stack">
      <app-legal-paper />
    </div>
  `,
})
export class LegalDoc {
  private readonly school = inject(SchoolStore);
  private readonly center = inject(CenterStore);
  protected readonly tenant = inject(TenantStore);
  private readonly router = inject(Router);
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);
  protected readonly action = new Action();

  protected readonly status = computed(() =>
    legalStatus(legalData(this.school, this.center, this.tenant)),
  );
  protected readonly sub = computed(() => {
    const { stale, published } = this.status();
    if (stale) return 'Đã đổi so với bản đang đăng';
    return published ? 'Đã đăng' : 'Xem trước, chưa đăng';
  });
  protected readonly publishLabel = computed(() =>
    this.status().stale ? 'Đăng lại trang công khai' : 'Đăng trang công khai',
  );

  protected async publish(): Promise<void> {
    if (!this.requirePro()) return;
    const { ready, checks, signature } = this.status();
    if (ready < checks.length) {
      this.toast.show(
        this.i18n.t('Còn thiếu {n} mục, hãy bổ sung trước.', { n: checks.length - ready }),
      );
      return;
    }
    if (signature.length > 20_000) {
      this.toast.show(this.i18n.t('Nội dung công khai quá dài, không đăng được.'));
      return;
    }
    if (await this.action.run(() => this.center.publish(signature))) {
      this.toast.show(this.i18n.t('Đã đăng trang công khai.'));
    }
  }

  protected print(): void {
    if (this.requirePro()) window.print();
  }

  private requirePro(): boolean {
    if (this.tenant.pro()) return true;
    void this.router.navigateByUrl('/owner/plan');
    return false;
  }
}

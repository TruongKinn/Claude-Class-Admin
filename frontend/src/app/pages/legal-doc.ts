import { Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { CenterStore, Staff } from '../core/center.store';
import { I18n, Params, TPipe } from '../core/i18n/i18n';
import { formatMoney, formatSchedule } from '../core/models';
import { SchoolStore } from '../core/school.store';
import { Theme } from '../core/theme';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';
import { Qr } from '../shared/qr';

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

/** Nội dung tờ công khai (biểu mẫu chính thức nên luôn là tiếng Việt). */
export function legalParts(school: SchoolStore, center: CenterStore): LegalPart[] {
  const legal = center.legal();
  const classes = school.classes();
  const lines = <T>(list: readonly T[], line: (item: T, i: number) => string) =>
    list.map(line).join('\n');
  return [
    {
      title: 'Cơ sở',
      body: `Địa chỉ: ${legal.address || GAP}\nĐiện thoại: ${legal.phone || GAP}`,
    },
    {
      title: '1. Môn học và thời lượng',
      body: lines(
        classes,
        (c) => `${c.name}: ${c.days.length} buổi mỗi tuần, ${legal.minutes} phút mỗi buổi`,
      ),
    },
    { title: '2. Địa điểm tổ chức', body: legal.place || GAP },
    { title: '3. Hình thức tổ chức', body: legal.mode || GAP },
    {
      title: '4. Thời khóa biểu',
      body: lines(classes, (c) => `${c.name}: ${formatSchedule(c)}, ${c.teacher}`),
    },
    {
      title: '5. Danh sách người dạy',
      body: lines(
        center.staff(),
        (t, i) =>
          `${i + 1}. ${t.name}\n    Trình độ: ${t.level || GAP}\n    Chuyên ngành: ${t.major || GAP}\n    Đơn vị công tác: ${t.unit || GAP}`,
      ),
    },
    {
      title: '6. Mức thu tiền học thêm',
      body: `${formatMoney(school.pricePerSession())} mỗi học sinh mỗi buổi`,
    },
  ];
}

/** Bảy mục kiểm tra và tình trạng trang công khai. */
export function legalStatus(school: SchoolStore, center: CenterStore) {
  const legal = center.legal();
  const classes = school.classes();
  const price = school.pricePerSession();
  const lacking = center.staff().filter((t) => !teacherComplete(t)).length;
  const checks: LegalCheck[] = [
    { name: 'Đăng ký kinh doanh', note: 'Bắt buộc trước khi tuyển sinh', ok: legal.registered },
    {
      name: 'Địa chỉ và điện thoại',
      note: 'Phần đầu của mẫu',
      ok: !!(legal.address && legal.phone),
    },
    {
      name: 'Môn học, thời lượng',
      note: 'Tự lấy từ lịch lớp',
      ok: classes.every((c) => c.days.length > 0),
    },
    { name: 'Địa điểm, hình thức', note: 'Mục 2 và 3', ok: !!(legal.place && legal.mode) },
    { name: 'Thời khóa biểu', note: 'Tự lấy từ lớp học', ok: classes.every((c) => !!c.teacher) },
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
  const parts = legalParts(school, center);
  const signature = JSON.stringify(parts);
  const published = center.published();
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
        <h2>Công khai thông tin về tuyển sinh các khóa học thêm năm 2026</h2>
        <p>{{ center.tenants()[0].name }}</p>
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
  protected readonly center = inject(CenterStore);
  protected readonly theme = inject(Theme);
  protected readonly parts = computed(() => legalParts(this.school, this.center));
}

@Component({
  selector: 'app-legal-doc',
  imports: [PageHeader, LegalPaper, Qr, TPipe],
  template: `
    <app-page-header heading="Bản công khai" [sub]="sub()" back="/owner/legal">
      <button type="button" class="btn primary" (click)="publish()">
        {{ publishLabel() | t }}{{ center.pro() ? '' : ' (Pro)' }}
      </button>
      <button type="button" class="btn" (click)="print()">
        {{ 'In bảng niêm yết kèm QR' | t }}{{ center.pro() ? '' : ' (Pro)' }}
      </button>
    </app-page-header>
    <div class="stack">
      <app-legal-paper />
      @if (status().published && !status().stale) {
        <app-qr />
      }
    </div>
  `,
})
export class LegalDoc {
  private readonly school = inject(SchoolStore);
  protected readonly center = inject(CenterStore);
  private readonly router = inject(Router);
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);

  protected readonly status = computed(() => legalStatus(this.school, this.center));
  protected readonly sub = computed(() => {
    const { stale, published } = this.status();
    if (stale) return 'Đã đổi so với bản đang đăng';
    return published ? 'Đang đăng: solop.example/trung-tam-1' : 'Xem trước, chưa đăng';
  });
  protected readonly publishLabel = computed(() =>
    this.status().stale ? 'Đăng lại trang công khai' : 'Đăng trang công khai',
  );

  protected publish(): void {
    if (!this.requirePro()) return;
    const { ready, checks, signature } = this.status();
    if (ready < checks.length) {
      this.toast.show(
        this.i18n.t('Còn thiếu {n} mục, hãy bổ sung trước.', { n: checks.length - ready }),
      );
      return;
    }
    this.center.published.set(signature);
    this.toast.show('Đã đăng trang công khai (giả lập).');
  }

  protected print(): void {
    if (this.requirePro()) this.toast.show('Bản demo: chưa tạo tệp in thật.');
  }

  private requirePro(): boolean {
    if (this.center.pro()) return true;
    this.router.navigateByUrl('/owner/plan');
    return false;
  }
}

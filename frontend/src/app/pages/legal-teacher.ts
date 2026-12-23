import { Action } from '../core/action';
import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { Router } from '@angular/router';
import { CenterStore } from '../core/center.store';
import { I18n, TPipe } from '../core/i18n/i18n';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';
import { LegalPaper } from './legal-doc';

@Component({
  selector: 'app-legal-teacher',
  imports: [PageHeader, LegalPaper, TPipe],
  template: `
    <app-page-header
      [heading]="person()?.name ?? 'Người dạy'"
      sub="Cột trong danh sách người dạy"
      back="/owner/legal"
    />
    @if (person()) {
      <div class="split">
        <form class="card fields" (submit)="save($event)">
          <label class="field"
            >{{ 'Trình độ chuyên môn' | t }}
            <input
              name="level"
              [value]="level()"
              (input)="level.set($any($event.target).value)"
              [placeholder]="'Cử nhân' | t"
            />
          </label>
          <label class="field"
            >{{ 'Chuyên ngành đào tạo' | t }}
            <input
              name="major"
              [value]="major()"
              (input)="major.set($any($event.target).value)"
              [placeholder]="'Sư phạm Toán' | t"
            />
          </label>
          <label class="field"
            >{{ 'Đơn vị công tác' | t }}
            <input
              name="unit"
              [value]="unit()"
              (input)="unit.set($any($event.target).value)"
              [placeholder]="'Tên trường hoặc Tự do' | t"
            />
          </label>
          <button type="submit" class="btn primary" [disabled]="action.busy()">
            {{ 'Lưu' | t }}
          </button>
        </form>
        <app-legal-paper class="preview" />
      </div>
    } @else if (!center.staff.loading()) {
      <p class="sub">{{ 'Không tìm thấy giáo viên.' | t }}</p>
    }
  `,
  styles: `
    .fields {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
      align-items: end;
    }
    .fields .btn {
      min-height: 46px;
    }
    @media (max-width: 860px) {
      .fields {
        grid-template-columns: minmax(0, 1fr);
      }
      .preview {
        display: none;
      }
    }
  `,
})
export class LegalTeacher {
  protected readonly center = inject(CenterStore);
  private readonly router = inject(Router);
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);
  protected readonly action = new Action();

  readonly staffId = input.required<string>();
  protected readonly person = computed(() =>
    this.center.staff.value().find((s) => s.id === this.staffId()),
  );
  protected readonly level = linkedSignal(() => this.person()?.level ?? '');
  protected readonly major = linkedSignal(() => this.person()?.major ?? '');
  protected readonly unit = linkedSignal(() => this.person()?.unit ?? '');

  constructor() {
    void this.center.staff.reload();
  }

  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    const person = this.person();
    const change = {
      level: this.level().trim(),
      major: this.major().trim(),
      unit: this.unit().trim(),
    };
    if (!person || !change.level || !change.major || !change.unit) {
      this.toast.show(this.i18n.t('Vui lòng nhập đủ thông tin.'));
      return;
    }
    if (await this.action.run(() => this.center.updateStaff(person, change))) {
      this.toast.show(this.i18n.t('Đã cập nhật người dạy.'));
      await this.router.navigateByUrl('/owner/legal');
    }
  }
}

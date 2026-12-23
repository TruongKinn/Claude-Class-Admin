import { Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Action } from '../core/action';
import { Account, CenterStore, NewAccount } from '../core/center.store';
import { I18n, TPipe } from '../core/i18n/i18n';
import { SchoolStore } from '../core/school.store';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';

const ROLE_LABEL: Record<Account['role'], string> = {
  OWNER: 'Chủ lớp',
  TEACHER: 'Giáo viên',
  PARENT: 'Phụ huynh',
  STUDENT: 'Học sinh',
};

@Component({
  selector: 'app-accounts',
  imports: [ReactiveFormsModule, PageHeader, TPipe],
  template: `
    <app-page-header
      heading="Tài khoản"
      [sub]="'{n} tài khoản' | t: { n: center.accounts.value().length }"
    />
    <div class="stack">
      <form class="card grid" [formGroup]="form" (ngSubmit)="add()">
        <label class="field"
          >{{ 'Vai' | t }}
          <select formControlName="role" (change)="clearLinks()">
            <option value="TEACHER">{{ 'Giáo viên' | t }}</option>
            <option value="PARENT">{{ 'Phụ huynh' | t }}</option>
            <option value="STUDENT">{{ 'Học sinh' | t }}</option>
          </select>
        </label>
        <label class="field"
          >{{ 'Họ tên' | t }}
          <input formControlName="fullName" autocomplete="off" />
        </label>
        <label class="field"
          >{{ 'Tên đăng nhập' | t }}
          <input formControlName="username" autocomplete="off" autocapitalize="none" />
        </label>
        <label class="field"
          >{{ 'Mật khẩu' | t }}
          <input type="password" formControlName="password" autocomplete="new-password" />
        </label>
        @if (form.controls.role.value === 'TEACHER') {
          <label class="field"
            >{{ 'Gắn với giáo viên' | t }}
            <select formControlName="staffId">
              <option value="">{{ 'Chọn giáo viên' | t }}</option>
              @for (p of freeStaff(); track p.id) {
                <option [value]="p.id">{{ p.name }}</option>
              }
            </select>
          </label>
        } @else {
          <fieldset class="field wide">
            <legend>{{ 'Gắn với học sinh' | t }}</legend>
            <div class="actions">
              @for (s of school.students.value(); track s.id) {
                <button
                  type="button"
                  class="pill"
                  [attr.aria-pressed]="picked().includes(s.id)"
                  (click)="pick(s.id)"
                >
                  {{ s.name }}, {{ school.classById(s.classId)?.name }}
                </button>
              }
            </div>
          </fieldset>
        }
        @if (error()) {
          <p class="error" role="alert">{{ error() | t }}</p>
        }
        <button type="submit" class="btn primary" [disabled]="action.busy()">
          {{ 'Tạo tài khoản' | t }}
        </button>
      </form>
      <section class="card list">
        @for (u of center.accounts.value(); track u.id) {
          <div class="row">
            <div class="info">
              <h2 class="name">{{ u.fullName }}</h2>
              <p class="sub">{{ u.username }}, {{ roles[u.role] | t }}</p>
            </div>
            <span class="tag" [class.good]="u.active" [class.bad]="!u.active">{{
              (u.active ? 'Hoạt động' : 'Đã khóa') | t
            }}</span>
            @if (u.role !== 'OWNER') {
              <div class="actions">
                <button
                  type="button"
                  class="btn primary"
                  [disabled]="action.busy()"
                  [attr.aria-label]="((u.active ? 'Tạm khóa' : 'Mở khóa') | t) + ' ' + u.username"
                  (click)="toggle(u)"
                >
                  {{ (u.active ? 'Tạm khóa' : 'Mở khóa') | t }}
                </button>
                <button type="button" class="btn" (click)="resetting.set(u.id)">
                  {{ 'Đặt lại mật khẩu' | t }}
                </button>
              </div>
              @if (resetting() === u.id) {
                <form class="reset" (submit)="$event.preventDefault(); reset(u, next.value)">
                  <label class="field"
                    >{{ 'Mật khẩu mới' | t }}
                    <input #next type="password" autocomplete="new-password" />
                  </label>
                  <button type="submit" class="btn primary" [disabled]="action.busy()">
                    {{ 'Lưu' | t }}
                  </button>
                </form>
              }
            }
          </div>
        } @empty {
          <p class="row sub">
            {{ (center.accounts.loading() ? 'Đang tải…' : 'Chưa có tài khoản nào.') | t }}
          </p>
        }
      </section>
    </div>
  `,
  styles: `
    .grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
      align-items: end;
    }
    fieldset {
      margin: 0;
      padding: 0;
      border: 0;
    }
    .wide,
    .error {
      grid-column: 1 / -1;
    }
    .list .row {
      flex-wrap: wrap;
    }
    .reset {
      flex-basis: 100%;
      display: flex;
      align-items: end;
      gap: 8px;
    }
    .reset .field {
      flex: 1;
    }
    @media (max-width: 860px) {
      .grid {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  `,
})
export class Accounts {
  protected readonly center = inject(CenterStore);
  protected readonly school = inject(SchoolStore);
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);
  protected readonly roles = ROLE_LABEL;
  protected readonly action = new Action();
  protected readonly error = signal('');
  protected readonly picked = signal<string[]>([]);
  protected readonly resetting = signal('');
  protected readonly form = inject(NonNullableFormBuilder).group({
    role: ['TEACHER' as NewAccount['role']],
    fullName: [''],
    username: [''],
    password: [''],
    staffId: [''],
  });
  /** Giáo viên chưa có tài khoản. */
  protected readonly freeStaff = computed(() => this.center.staff.value().filter((p) => !p.userId));

  constructor() {
    void this.center.accounts.reload();
    void this.center.staff.reload();
    void this.school.students.reload();
    void this.school.classes.reload();
  }

  protected clearLinks(): void {
    this.picked.set([]);
    this.form.controls.staffId.setValue('');
  }

  /** Phụ huynh chọn được nhiều con; tài khoản học sinh đúng một học sinh. */
  protected pick(id: string): void {
    const one = this.form.controls.role.value === 'STUDENT';
    this.picked.update((list) =>
      list.includes(id) ? list.filter((x) => x !== id) : one ? [id] : [...list, id],
    );
  }

  protected async add(): Promise<void> {
    const { role, fullName, password, staffId } = this.form.getRawValue();
    const username = this.form.controls.username.value.trim().toLowerCase();
    const linked = role === 'TEACHER' ? !!staffId : this.picked().length > 0;
    if (!fullName.trim() || !/^[a-z0-9._]{4,60}$/.test(username) || password.length < 8) {
      this.error.set('Nhập họ tên, tên đăng nhập (4 ký tự trở lên) và mật khẩu từ 8 ký tự.');
      return;
    }
    if (!linked) {
      this.error.set('Chọn người được gắn với tài khoản.');
      return;
    }
    this.error.set('');
    const account: NewAccount = {
      username,
      password,
      fullName: fullName.trim(),
      role,
      ...(role === 'TEACHER' ? { staffId } : { studentIds: this.picked() }),
    };
    if (await this.action.run(() => this.center.addAccount(account))) {
      this.form.reset({ role });
      this.picked.set([]);
      void this.center.staff.reload();
      this.toast.show(this.i18n.t('Đã tạo tài khoản.'));
    }
  }

  protected async toggle(user: Account): Promise<void> {
    if (await this.action.run(() => this.center.updateAccount(user.id, { active: !user.active }))) {
      this.toast.show(this.i18n.t('Đã cập nhật.'));
    }
  }

  protected async reset(user: Account, password: string): Promise<void> {
    if (password.length < 8) {
      this.toast.show(this.i18n.t('Mật khẩu phải có ít nhất 8 ký tự.'));
      return;
    }
    if (await this.action.run(() => this.center.updateAccount(user.id, { password }))) {
      this.resetting.set('');
      this.toast.show(this.i18n.t('Đã đổi mật khẩu.'));
    }
  }
}

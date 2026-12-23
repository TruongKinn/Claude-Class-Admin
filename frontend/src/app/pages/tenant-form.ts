import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { CenterStore } from '../core/center.store';
import { TPipe } from '../core/i18n/i18n';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-tenant-form',
  imports: [PageHeader, TPipe],
  template: `
    <app-page-header
      heading="Đăng ký trung tâm"
      sub="Bắt đầu với gói Miễn phí"
      back="/admin/tenants"
    />
    <form class="card form narrow" (submit)="save($event)">
      <label class="field"
        >{{ 'Tên trung tâm' | t }}
        <input
          name="name"
          autocomplete="off"
          [value]="name()"
          (input)="name.set($any($event.target).value)"
          [placeholder]="'Trung tâm 3' | t"
        />
      </label>
      <button type="submit" class="btn primary">{{ 'Tạo' | t }}</button>
    </form>
  `,
})
export class TenantForm {
  private readonly center = inject(CenterStore);
  private readonly router = inject(Router);
  private readonly toast = inject(Toast);
  protected readonly name = signal('');

  protected save(event: Event): void {
    event.preventDefault();
    const name = this.name().trim();
    if (!name) {
      this.toast.show('Vui lòng nhập đủ thông tin.');
      return;
    }
    this.center.addTenant(name);
    this.toast.show('Đã tạo trung tâm.');
    this.router.navigateByUrl('/admin/tenants');
  }
}

import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CenterStore } from '../core/center.store';
import { TPipe } from '../core/i18n/i18n';
import { SchoolStore } from '../core/school.store';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';
import { LegalPaper, legalStatus, teacherComplete } from './legal-doc';

@Component({
  selector: 'app-legal',
  imports: [PageHeader, RouterLink, LegalPaper, TPipe],
  template: `
    <app-page-header heading="Hồ sơ dạy thêm" sub="Công khai đúng mẫu, tự cập nhật" />
    <div class="split">
      <div class="column">
        <section class="hero">
          <p class="label">
            {{ (status().stale ? 'Thông tin vừa thay đổi' : 'Mức độ hoàn thiện') | t }}
          </p>
          <p class="amount">
            {{ '{ready} / {n} mục' | t: { ready: status().ready, n: status().checks.length } }}
          </p>
          <p class="label">{{ note() | t }}</p>
          <div class="actions">
            <a class="btn accent" routerLink="/owner/legal/doc">{{ 'Xem bản công khai' | t }}</a>
            <a class="btn ghost" routerLink="/owner/legal/edit">{{ 'Điền thông tin' | t }}</a>
          </div>
        </section>

        @for (check of status().checks; track check.name; let i = $index) {
          <section class="card item">
            <div class="top">
              <div class="info">
                <h2 class="name">{{ check.name | t }}</h2>
                <p class="sub">{{ check.note | t: check.params }}</p>
              </div>
              <span class="tag" [class.good]="check.ok" [class.bad]="!check.ok">
                {{ (check.ok ? 'Đủ' : 'Thiếu') | t }}
              </span>
            </div>
            @if (i === 0 && !check.ok) {
              <div class="actions">
                <button type="button" class="btn primary" (click)="register()">
                  {{ 'Tôi đã đăng ký' | t }}
                </button>
              </div>
            } @else if (i === 1 || i === 3 || i === 6) {
              <div class="actions">
                <a
                  class="btn primary"
                  routerLink="/owner/legal/edit"
                  [attr.aria-label]="('Sửa' | t) + ' ' + (check.name | t)"
                  >{{ 'Sửa' | t }}</a
                >
              </div>
            }
          </section>
        }

        @for (person of center.staff(); track person.id) {
          <section class="card item">
            <div class="top">
              <div class="info">
                <h2 class="name">{{ person.name | t }}</h2>
                <p class="sub">
                  @if (complete(person)) {
                    {{ person.level | t }}, {{ person.major | t }}
                  } @else {
                    {{ 'Thiếu trình độ, chuyên ngành hoặc đơn vị' | t }}
                  }
                </p>
              </div>
              <span class="tag" [class.good]="complete(person)" [class.bad]="!complete(person)">
                {{ (complete(person) ? 'Đủ' : 'Thiếu') | t }}
              </span>
            </div>
            <div class="actions">
              <a
                class="btn primary"
                [routerLink]="['/owner/legal/teachers', person.id]"
                [attr.aria-label]="('Cập nhật' | t) + ' ' + person.name"
                >{{ 'Cập nhật' | t }}</a
              >
            </div>
          </section>
        }

        <section class="card item">
          <div class="top">
            <div class="info">
              <h2 class="name">{{ 'Báo cáo của giáo viên đang dạy ở trường' | t }}</h2>
              <p class="sub">{{ 'Gửi hiệu trưởng trước khi dạy thêm (Mẫu số 03)' | t }}</p>
            </div>
            <span class="tag" [class.good]="center.report03()" [class.bad]="!center.report03()">
              {{ (center.report03() ? 'Đã gửi' : 'Chưa gửi') | t }}
            </span>
          </div>
        </section>
      </div>
      <app-legal-paper class="preview" />
    </div>
  `,
  styles: `
    .column {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .item {
      display: flex;
      flex-direction: column;
      gap: 10px;
      padding: 14px;
    }
    .top {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .info {
      flex: 1;
      min-width: 0;
    }
    /* Điện thoại không có khung xem trước, mở trang Bản công khai. */
    @media (max-width: 860px) {
      .preview {
        display: none;
      }
    }
  `,
})
export class Legal {
  private readonly school = inject(SchoolStore);
  protected readonly center = inject(CenterStore);
  private readonly toast = inject(Toast);
  protected readonly complete = teacherComplete;

  protected readonly status = computed(() => legalStatus(this.school, this.center));
  protected readonly note = computed(() => {
    const { stale, published, ready, checks } = this.status();
    if (stale) return 'Đăng lại để trang công khai đúng';
    return published && ready === checks.length
      ? 'Trang công khai đang đúng với dữ liệu'
      : 'Điền đủ rồi đăng trang công khai';
  });

  protected register(): void {
    this.center.updateLegal({ registered: true });
    this.toast.show('Đã ghi nhận.');
  }
}

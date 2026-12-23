import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Role } from '../core/models';
import { Session, homeOf } from '../core/session';

@Component({
  selector: 'app-login',
  template: `
    <main>
      <section class="hero">
        <h1>Thu đủ học phí, lớp học gọn gàng</h1>
        <p>Một chỗ cho học sinh, lịch lớp, điểm danh và học phí.</p>
      </section>
      <section class="stack">
        <p class="sub">Bản xem thử giao diện. Chọn vai để vào, chưa cần tài khoản.</p>
        @for (item of roles; track item.role) {
          <div class="card">
            <div>
              <h2 class="name">{{ item.name }}</h2>
              <p class="sub">{{ item.detail }}</p>
            </div>
            <button
              type="button"
              class="btn primary"
              [attr.aria-label]="'Vào vai ' + item.name"
              (click)="enter(item.role)"
            >
              Vào
            </button>
          </div>
        }
      </section>
    </main>
  `,
  styles: `
    main {
      min-height: 100dvh;
      max-width: 1240px;
      margin: 0 auto;
      padding: 48px;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 48px;
      align-items: center;
    }
    .hero {
      padding: 56px 48px;
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    h1 {
      font-size: 46px;
      line-height: 1.25;
    }
    .hero p {
      font-size: 17px;
      line-height: 1.6;
    }
    .card {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    @media (max-width: 860px) {
      main {
        grid-template-columns: 1fr;
        align-content: center;
        gap: 20px;
        padding: 20px 16px;
      }
      .hero {
        padding: 28px 22px;
        gap: 10px;
      }
      h1 {
        font-size: 30px;
      }
      .hero p {
        font-size: 15px;
      }
    }
  `,
})
export class Login {
  private readonly session = inject(Session);
  private readonly router = inject(Router);
  protected readonly roles: { role: Role; name: string; detail: string }[] = [
    { role: 'owner', name: 'Chủ lớp', detail: 'Lớp, học sinh, học phí' },
    { role: 'teacher', name: 'Giáo viên', detail: 'Lịch dạy, điểm danh, nhận xét' },
  ];

  protected enter(role: Role): void {
    this.session.enter(role);
    this.router.navigateByUrl(homeOf(role));
  }
}

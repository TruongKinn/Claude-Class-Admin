import { Injectable, inject, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Role } from './models';
import { readStorage, writeStorage } from './storage';

const KEY = 'class-admin.role';

/** Chọn vai để xem giao diện, CHƯA phải đăng nhập thật. Phân quyền thật phải nằm ở backend. */
@Injectable({ providedIn: 'root' })
export class Session {
  private readonly _role = signal<Role | null>(parseRole(readStorage(KEY)));
  readonly role = this._role.asReadonly();

  enter(role: Role): void {
    this._role.set(role);
    writeStorage(KEY, role);
  }

  leave(): void {
    this._role.set(null);
    writeStorage(KEY, null);
  }
}

function parseRole(value: string | null): Role | null {
  return value === 'owner' || value === 'teacher' ? value : null;
}

export const homeOf = (role: Role): string => '/' + role;

/** Cho vào khi đã chọn vai và vai nằm trong danh sách. */
export const requireRole =
  (...allowed: Role[]): CanActivateFn =>
  () => {
    const role = inject(Session).role();
    if (role && allowed.includes(role)) return true;
    return inject(Router).parseUrl(role ? homeOf(role) : '/login');
  };

export const redirectIfEntered: CanActivateFn = () => {
  const role = inject(Session).role();
  return role ? inject(Router).parseUrl(homeOf(role)) : true;
};

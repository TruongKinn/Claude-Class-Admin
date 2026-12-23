import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class Toast {
  private readonly _message = signal('');
  private timer?: ReturnType<typeof setTimeout>;
  readonly message = this._message.asReadonly();

  show(message: string): void {
    clearTimeout(this.timer);
    this._message.set(message);
    this.timer = setTimeout(() => this._message.set(''), 5000);
  }

  close(): void {
    clearTimeout(this.timer);
    this._message.set('');
  }
}

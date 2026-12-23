import { signal } from '@angular/core';

/**
 * Một thao tác ghi: đang chạy thì bỏ qua lần bấm tiếp theo. Trả về false khi không làm được; lỗi
 * từ máy chủ đã được hiện bằng Toast.
 */
export class Action {
  private readonly _busy = signal(false);
  readonly busy = this._busy.asReadonly();

  async run(work: () => Promise<unknown>): Promise<boolean> {
    if (this._busy()) return false;
    this._busy.set(true);
    try {
      await work();
      return true;
    } catch {
      return false;
    } finally {
      this._busy.set(false);
    }
  }
}

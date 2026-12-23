import { signal, untracked } from '@angular/core';

/**
 * Một phần dữ liệu lấy từ máy chủ. Lần gọi sau cùng thắng; sau reset() thì kết quả đang bay về bị
 * bỏ. Lỗi đã được hiện bằng Toast ở interceptor nên ở đây không ném ra.
 */
export class Remote<T> {
  private readonly _value;
  private readonly _loading = signal(false);
  private readonly _loaded = signal(false);
  private sequence = 0;
  private wanted = false;

  constructor(
    private readonly initial: T,
    private readonly fetch: () => Promise<T>,
  ) {
    this._value = signal<T>(initial);
  }

  get value() {
    return this._value.asReadonly();
  }
  get loading() {
    return this._loading.asReadonly();
  }
  get loaded() {
    return this._loaded.asReadonly();
  }

  reload(): Promise<void> {
    // untracked: gọi được từ effect mà không tạo phụ thuộc.
    return untracked(async () => {
      this.wanted = true;
      const mine = ++this.sequence;
      this._loading.set(true);
      try {
        const value = await this.fetch();
        if (mine !== this.sequence) return;
        this._value.set(value);
        this._loaded.set(true);
      } catch {
        // Giữ dữ liệu cũ.
      } finally {
        if (mine === this.sequence) this._loading.set(false);
      }
    });
  }

  /** Nạp lại sau một thao tác, chỉ khi phần này đã từng được dùng (tránh gọi API ngoài quyền). */
  refresh(): Promise<void> {
    return this.wanted ? this.reload() : Promise.resolve();
  }

  reset(): void {
    this.sequence++;
    this.wanted = false;
    this._value.set(this.initial);
    this._loading.set(false);
    this._loaded.set(false);
  }
}

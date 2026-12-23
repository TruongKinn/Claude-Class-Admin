/** localStorage có thể bị trình duyệt chặn; khi đó app vẫn chạy, chỉ không nhớ lựa chọn. */
export function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStorage(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Bỏ qua: không lưu được thì dùng giá trị trong bộ nhớ.
  }
}

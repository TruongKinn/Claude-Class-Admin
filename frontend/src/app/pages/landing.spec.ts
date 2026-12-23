import { TestBed } from '@angular/core/testing';
import { FakeBackend } from '../../testing/backend';
import { ApiConfig } from '../core/api';
import { Theme } from '../core/theme';

describe('Trang giới thiệu', () => {
  let backend: FakeBackend;

  beforeEach(async () => {
    backend = await FakeBackend.create({
      'GET /students': [],
      'GET /classes': [],
      'GET /fees/summary': null,
      'GET /fees/risk': [],
      'GET /staff': [],
      'GET /legal': null,
    });
  });

  const link = (text: string) =>
    [...backend.page.querySelectorAll('a')].find((a) => a.textContent?.trim() === text)!;
  const owed = () => backend.page.querySelector('.owed')?.textContent?.trim();
  const theme = () => TestBed.inject(Theme);

  it('khách chưa đăng nhập thấy trang giới thiệu ở địa chỉ gốc', async () => {
    await backend.open('/');
    expect(backend.url).toBe('/');
    expect(backend.page.querySelector('h1')?.textContent).toContain('Thu đủ học phí');
    expect(backend.log).toHaveLength(0);
  });

  it('đã đăng nhập thì về trang của vai', async () => {
    await backend.signIn('teacher');
    backend.routes['GET /slots'] = [];
    await backend.open('/');
    expect(backend.url).toBe('/teacher');
  });

  it('app đóng gói vào thẳng trang đăng nhập', async () => {
    Object.assign(TestBed.inject(ApiConfig), { native: true });
    await backend.open('/');
    expect(backend.url).toBe('/login');
  });

  it('địa chỉ lạ vẫn về trang đăng nhập', async () => {
    await backend.open('/khong-co');
    expect(backend.url).toBe('/login');
  });

  it('nút đăng ký mở biểu mẫu đăng ký', async () => {
    await backend.open('/');
    link('Đăng ký dùng thử').click();
    await backend.settle();
    expect(backend.url).toBe('/login?register=1');
    expect(backend.page.querySelector('[formControlName=centerName]')).toBeTruthy();
  });

  it('bấm đã nhận tiền thì tổng giảm, làm lại thì như cũ', async () => {
    await backend.open('/');
    expect(owed()).toBe('3.150.000đ');
    backend.button('Đã nhận tiền').click();
    await backend.settle();
    expect(owed()).toBe('1.950.000đ');
    backend.button('Làm lại').click();
    await backend.settle();
    expect(owed()).toBe('3.150.000đ');
  });

  it('theme Pro chỉ xem thử, rời trang là trở về', async () => {
    await backend.open('/');
    const look = (id: string) =>
      backend.page.querySelector<HTMLButtonElement>(`[data-look=${id}]`)!;
    look('bien').click();
    look('demvang').click();
    await backend.settle();
    expect(theme().appearance().theme).toBe('demvang');
    expect(theme().saved().theme).toBe('bien');

    // Đổi ngôn ngữ trong lúc xem thử vẫn được lưu.
    backend.page.querySelector<HTMLButtonElement>('[aria-label="Đổi ngôn ngữ"]')!.click();
    await backend.settle();
    expect(theme().saved()).toMatchObject({ lang: 'en', theme: 'bien' });
    expect(theme().appearance().theme).toBe('demvang');

    await backend.open('/login');
    expect(theme().appearance().theme).toBe('bien');
  });
});

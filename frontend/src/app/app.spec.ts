import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Router } from '@angular/router';
import { routes } from './app.routes';
import { CenterStore } from './core/center.store';
import { SchoolStore } from './core/school.store';
import { Session } from './core/session';
import { Theme } from './core/theme';
import { Toast } from './core/toast';

describe('App', () => {
  let harness: RouterTestingHarness;
  const page = () => harness.routeNativeElement as HTMLElement;
  const url = () => TestBed.inject(Router).url;
  const button = (text: string) =>
    [...page().querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === text,
    ) as HTMLButtonElement;
  const type = (selector: string, value: string) => {
    const el = page().querySelector(selector) as HTMLInputElement;
    el.value = value;
    el.dispatchEvent(new Event('input'));
  };

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter(routes, withComponentInputBinding())],
    });
    harness = await RouterTestingHarness.create();
  });

  it('chưa chọn vai thì về trang chọn vai', async () => {
    await harness.navigateByUrl('/owner/fees');
    expect(url()).toBe('/login');
  });

  it('giáo viên không vào được trang của chủ lớp', async () => {
    TestBed.inject(Session).enter('teacher');
    await harness.navigateByUrl('/owner/fees');
    expect(url()).toBe('/teacher');
  });

  it('xác nhận thu học phí', async () => {
    TestBed.inject(Session).enter('owner');
    await harness.navigateByUrl('/owner/fees');
    button('Chờ xác nhận').click();
    await harness.fixture.whenStable();
    expect(page().querySelectorAll('.list .row').length).toBe(1);
    button('Xác nhận đã thu').click();
    await harness.fixture.whenStable();
    expect(TestBed.inject(SchoolStore).studentById('5')?.receipts).toEqual([7]);
    expect(page().textContent).toContain('Không có học sinh nào');
  });

  it('thêm lớp: báo lỗi khi thiếu, lưu xong thì mở lớp mới', async () => {
    TestBed.inject(Session).enter('owner');
    TestBed.inject(CenterStore).upgrade(false);
    await harness.navigateByUrl('/owner/classes/new');
    type('input[formControlName=name]', 'Toán 7');
    type('input[type=time]', '17:30');
    button('Lưu lớp').click();
    await harness.fixture.whenStable();
    expect(page().querySelector('[role=alert]')).toBeTruthy();
    button('T5').click();
    button('T3').click();
    button('Lưu lớp').click();
    await harness.fixture.whenStable();
    expect(TestBed.inject(SchoolStore).classes().at(-1)).toMatchObject({
      name: 'Toán 7',
      days: ['T3', 'T5'],
      time: '17:30',
    });
    expect(url()).toMatch(/^\/owner\/classes\/new-\d+$/);
  });

  it('gói Miễn phí không thêm được lớp thứ ba', async () => {
    TestBed.inject(Session).enter('owner');
    await harness.navigateByUrl('/owner/classes/new');
    expect(page().querySelector('form')).toBeNull();
    expect(page().textContent).toContain('Gói Miễn phí tối đa 2 lớp.');
  });

  it('trang chủ lớp: thu ngay trên thẻ, ẩn khối theo tùy chỉnh', async () => {
    TestBed.inject(Session).enter('owner');
    await harness.navigateByUrl('/owner');
    expect(page().querySelectorAll('.dues .line').length).toBe(3);
    button('Đã thu').click();
    await harness.fixture.whenStable();
    expect(page().querySelectorAll('.dues .line').length).toBe(2);
    expect(page().querySelectorAll('.quick, .chart, .sched').length).toBe(3);
    TestBed.inject(Theme).update({ quick: false, chart: false, schedule: false });
    await harness.fixture.whenStable();
    expect(page().querySelectorAll('.quick, .chart, .sched').length).toBe(0);
  });

  it('thu học phí: chưa có Pro thì mời xem gói, có Pro thì giả lập tiền về', async () => {
    TestBed.inject(Session).enter('owner');
    await harness.navigateByUrl('/owner/collect');
    expect(button('Giả lập tiền về')).toBeUndefined();
    TestBed.inject(CenterStore).upgrade(false);
    await harness.fixture.whenStable();
    button('Giả lập tiền về').click();
    expect(TestBed.inject(SchoolStore).studentById('2')?.receipts).toEqual([8]);
  });

  it('cảnh báo nghỉ học giấu tên khi chưa có Pro', async () => {
    TestBed.inject(Session).enter('owner');
    await harness.navigateByUrl('/owner/risk');
    expect(page().textContent).not.toContain('Chi');
    TestBed.inject(CenterStore).upgrade(false);
    await harness.fixture.whenStable();
    expect(page().querySelector('.row .name')?.textContent).toBe('Chi');
  });

  it('không xóa được học sinh mẫu của vai phụ huynh', async () => {
    TestBed.inject(Session).enter('owner');
    await harness.navigateByUrl('/owner/classes/A');
    const ask = vi.spyOn(window, 'confirm').mockReturnValue(true);
    (page().querySelector('[aria-label="Xóa Bình khỏi lớp"]') as HTMLButtonElement).click();
    expect(TestBed.inject(SchoolStore).studentById('2')).toBeDefined();
    expect(TestBed.inject(Toast).message()).toContain('không xóa được');
    ask.mockRestore();
  });

  it('điểm danh chỉ ghi khi bấm lưu', async () => {
    TestBed.inject(Session).enter('teacher');
    await harness.navigateByUrl('/teacher/classes/A/attendance');
    const store = TestBed.inject(SchoolStore);
    button('Đánh vắng').click();
    await harness.fixture.whenStable();
    expect(store.studentById('1')?.present).toBe(true);
    button('Lưu và báo phụ huynh').click();
    expect(store.studentById('1')?.present).toBe(false);
  });

  it('theme được áp lên trang và nhớ lại', () => {
    const theme = TestBed.inject(Theme);
    theme.update({ theme: 'bien', mode: 'dark' });
    TestBed.tick();
    expect(document.documentElement.dataset).toMatchObject({ theme: 'bien', mode: 'dark' });
    expect(localStorage.getItem('class-admin.appearance')).toContain('bien');
  });
});

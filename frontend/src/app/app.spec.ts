import { TestBed } from '@angular/core/testing';
import { Fail, FakeBackend, classRoom, student, tenant, tokens } from '../testing/backend';
import { REFRESH_KEY } from './core/session';
import { Theme } from './core/theme';
import { Toast } from './core/toast';

const summary = {
  month: '2026-12',
  collected: 0,
  outstanding: 1_200_000,
  unpaidStudents: 1,
  pendingStudents: 0,
  history: [{ month: '2026-12', collected: 0 }],
};

describe('App', () => {
  let backend: FakeBackend;

  beforeEach(async () => {
    backend = await FakeBackend.create({
      'GET /students': [student('1')],
      'GET /classes': [classRoom('A'), classRoom('B')],
      'GET /fees/summary': summary,
      'GET /fees/risk': [],
      'GET /staff': [],
      'GET /legal': null,
    });
  });

  it('chưa đăng nhập thì về trang đăng nhập', async () => {
    await backend.open('/owner/fees');
    expect(backend.url).toBe('/login');
  });

  it('mở lại trang thì lấy lại phiên bằng refresh token', async () => {
    localStorage.setItem(
      REFRESH_KEY,
      JSON.stringify({ base: 'http://localhost:8080/api', token: 'old', userId: 'u-owner' }),
    );
    backend.routes['POST /auth/refresh'] = tokens('owner');
    await backend.open('/owner/fees');
    expect(backend.url).toBe('/owner/fees');
  });

  it('đăng nhập: nút điền nhanh chỉ điền tên, vai lấy từ máy chủ', async () => {
    await backend.open('/login');
    backend.button('Giáo viên').click();
    expect(
      (backend.page.querySelector('[formControlName=username]') as HTMLInputElement).value,
    ).toBe('giaovien');
    backend.type('[formControlName=password]', 'mat-khau-thu');
    backend.routes['POST /auth/login'] = tokens('teacher');
    backend.routes['GET /slots'] = [];
    await backend.submit();
    expect(backend.url).toBe('/teacher');
    expect(backend.calls('POST /auth/login')[0].body).toEqual({
      username: 'giaovien',
      password: 'mat-khau-thu',
    });
  });

  it('giáo viên không vào được trang của chủ lớp', async () => {
    await backend.signIn('teacher');
    backend.routes['GET /slots'] = [];
    await backend.open('/owner/fees');
    expect(backend.url).toBe('/teacher');
  });

  it('bấm thu hai lần chỉ gửi một, rồi nạp lại', async () => {
    await backend.signIn('owner');
    await backend.open('/owner/fees');
    backend.routes['POST /fees/1/collect'] = { amount: 1_200_000, sessions: 8 };
    const button = backend.button('Xác nhận đã thu');
    button.click();
    button.click();
    await backend.settle();
    expect(backend.calls('POST /fees/1/collect')).toHaveLength(1);
    expect(backend.calls('GET /students')).toHaveLength(2);
    expect(TestBed.inject(Toast).message()).toContain('1.200.000đ');
  });

  it('thêm lớp: báo lỗi khi thiếu, gửi đúng dữ liệu', async () => {
    backend.routes['GET /tenant'] = tenant({ pro: true, classLimit: null });
    await backend.signIn('owner');
    await backend.open('/owner/classes/new');
    backend.type('input[formControlName=name]', 'Toán 7');
    backend.type('input[type=time]', '17:30');
    await backend.submit();
    expect(backend.page.querySelector('[role=alert]')).toBeTruthy();
    backend.button('T5').click();
    backend.button('T3').click();
    backend.routes['POST /classes'] = classRoom('C');
    await backend.submit();
    expect(backend.calls('POST /classes')[0].body).toEqual({
      name: 'Toán 7',
      days: ['T3', 'T5'],
      time: '17:30',
    });
    expect(backend.url).toBe('/owner/classes/C');
  });

  it('gói Miễn phí đủ số lớp thì khóa biểu mẫu', async () => {
    await backend.signIn('owner');
    await backend.open('/owner/classes/new');
    expect(backend.page.querySelector('form')).toBeNull();
    expect(backend.page.textContent).toContain('Gói Miễn phí tối đa 2 lớp.');
  });

  it('điểm danh chỉ gửi khi bấm lưu', async () => {
    await backend.signIn('teacher');
    backend.routes['GET /classes/A/attendance'] = { date: '', saved: false, records: [] };
    backend.routes['PUT /classes/A/attendance'] = null;
    await backend.open('/teacher/classes/A/attendance');
    backend.button('Đánh vắng').click();
    await backend.settle();
    expect(backend.calls('PUT /classes/A/attendance')).toHaveLength(0);
    backend.button('Lưu và báo phụ huynh').click();
    await backend.settle();
    expect(backend.calls('PUT /classes/A/attendance')[0].body).toMatchObject({
      absentStudentIds: ['1'],
    });
  });

  it('chủ lớp tạo tài khoản giáo viên gắn với nhân sự', async () => {
    await backend.signIn('owner');
    backend.routes['GET /users'] = [];
    backend.routes['GET /staff'] = [{ id: 's1', name: 'Giáo viên 1', userId: null }];
    backend.routes['POST /users'] = {};
    await backend.open('/owner/accounts');
    backend.type('[formControlName=fullName]', 'Cô A');
    backend.type('[formControlName=username]', 'co.a');
    backend.type('[formControlName=password]', 'mat-khau-thu');
    backend.type('[formControlName=staffId]', 's1');
    await backend.submit();
    expect(backend.calls('POST /users')[0].body).toEqual({
      username: 'co.a',
      password: 'mat-khau-thu',
      fullName: 'Cô A',
      role: 'TEACHER',
      staffId: 's1',
    });
  });

  it('lỗi máy chủ khi xếp trùng phòng thì ở lại trang', async () => {
    await backend.signIn('owner');
    backend.routes['GET /rooms'] = [{ id: 'r', name: 'Phòng 1', capacity: 10 }];
    backend.routes['POST /slots'] = new Fail(409, 'Trùng phòng.');
    await backend.open('/owner/slots/new');
    backend.type('[formControlName=time]', '18:00');
    await backend.submit();
    expect(backend.url).toBe('/owner/slots/new');
    expect(TestBed.inject(Toast).message()).toBe('Trùng phòng.');
  });

  it('theme được áp lên trang và nhớ lại', () => {
    const theme = TestBed.inject(Theme);
    theme.update({ theme: 'bien', mode: 'dark' });
    TestBed.tick();
    expect(document.documentElement.dataset).toMatchObject({ theme: 'bien', mode: 'dark' });
    expect(localStorage.getItem('class-admin.appearance')).toContain('bien');
  });
});

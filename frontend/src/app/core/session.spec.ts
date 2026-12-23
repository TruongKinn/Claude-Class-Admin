import { TestBed } from '@angular/core/testing';
import { Fail, FakeBackend, student, tokens } from '../../testing/backend';
import { Oidc, PENDING_KEY } from './oidc';
import { Api } from './api';
import { SchoolStore } from './school.store';
import { REFRESH_KEY, Session } from './session';
import { Toast } from './toast';

describe('Phiên đăng nhập', () => {
  let backend: FakeBackend;
  const session = () => TestBed.inject(Session);
  const api = () => TestBed.inject(Api);
  /** Access token cũ đã hết hạn: chỉ nhận token thứ hai. */
  const needsNewToken = (r: { headers: { get(n: string): string | null } }) =>
    r.headers.get('Authorization') === 'Bearer access-2' ? [] : new Fail(401);
  const body = (key: string) => new URLSearchParams(backend.calls(key)[0].body as string);

  beforeEach(async () => {
    backend = await FakeBackend.create();
    await backend.signIn('owner');
  });

  it('gắn Bearer; access token không nằm trong localStorage', async () => {
    await backend.settle(api().get('/tenant'));
    expect(backend.log[0].headers.get('Authorization')).toBe('Bearer access-1');
    expect(localStorage.getItem(REFRESH_KEY)).toContain('refresh-1');
    expect(JSON.stringify({ ...localStorage })).not.toContain('access-1');
  });

  it('nhiều yêu cầu cùng 401 chỉ làm mới một lần rồi gửi lại', async () => {
    Object.assign(backend.routes, {
      'GET /classes': needsNewToken,
      'GET /students': needsNewToken,
      'POST /token': tokens(2),
    });
    await backend.settle(Promise.all([api().get('/classes'), api().get('/students')]));
    expect(backend.calls('POST /token')).toHaveLength(1);
    expect(body('POST /token').get('refresh_token')).toBe('refresh-1');
    expect(backend.calls('GET /classes')).toHaveLength(2);
    expect(localStorage.getItem(REFRESH_KEY)).toContain('refresh-2');
  });

  it('dùng token mới nhất trong localStorage (tab khác vừa đổi)', async () => {
    const stored = JSON.parse(localStorage.getItem(REFRESH_KEY)!);
    localStorage.setItem(REFRESH_KEY, JSON.stringify({ ...stored, token: 'from-other-tab' }));
    backend.routes['POST /token'] = tokens(2);
    await backend.settle(session().refresh());
    expect(body('POST /token').get('refresh_token')).toBe('from-other-tab');
  });

  it('hết phiên thì xóa dữ liệu và về đăng nhập', async () => {
    backend.routes['GET /students'] = [student('1')];
    const store = TestBed.inject(SchoolStore);
    await backend.settle(store.students.reload());
    expect(store.students.value()).toHaveLength(1);
    Object.assign(backend.routes, {
      'GET /students': new Fail(401),
      'POST /token': new Fail(400),
    });
    await backend.settle(store.students.reload());
    expect(session().user()).toBeNull();
    expect(store.students.value()).toEqual([]);
    expect(localStorage.getItem(REFRESH_KEY)).toBeNull();
    expect(backend.url).toBe('/login');
    expect(TestBed.inject(Toast).message()).toContain('hết hạn');
  });

  it('mất mạng khi làm mới thì giữ phiên', async () => {
    Object.assign(backend.routes, {
      'GET /tenant': new Fail(401),
      'POST /token': 'offline',
    });
    await backend.settle(
      api()
        .get('/tenant')
        .catch(() => undefined),
    );
    expect(session().user()).not.toBeNull();
    expect(localStorage.getItem(REFRESH_KEY)).toContain('refresh-1');
  });

  it('đăng xuất thu hồi token và xóa dữ liệu', async () => {
    backend.routes['POST /logout'] = null;
    await backend.settle(session().logout());
    expect(body('POST /logout').get('refresh_token')).toBe('refresh-1');
    expect(localStorage.getItem(REFRESH_KEY)).toBeNull();
    expect(session().role()).toBeNull();
  });

  it('đăng nhập dùng PKCE, không gửi mật khẩu qua app', async () => {
    const url = TestBed.inject(Oidc).authorizationUrl();
    await backend.settle(url);
    const query = new URL(await url).searchParams;
    expect(query.get('code_challenge_method')).toBe('S256');
    expect(query.get('redirect_uri')).toContain('/auth/callback');
    expect(query.get('state')).toBe(JSON.parse(localStorage.getItem(PENDING_KEY)!).state);
  });

  it('bỏ kết quả đăng nhập có state lạ', async () => {
    localStorage.setItem(PENDING_KEY, JSON.stringify({ state: 'dung', verifier: 'v' }));
    await backend.settle(session().complete('code', 'gia-mao'));
    expect(backend.calls('POST /token')).toHaveLength(0);
  });

  it('tài khoản bị khóa trong app thì đóng cả phiên Keycloak', async () => {
    Object.assign(backend.routes, {
      'GET /tenant': new Fail(401),
      'POST /token': tokens(2),
      'GET /auth/me': new Fail(401),
      'POST /logout': null,
    });
    await backend.settle(
      api()
        .get('/tenant')
        .catch(() => undefined),
    );
    expect(session().user()).toBeNull();
    expect(localStorage.getItem(REFRESH_KEY)).toBeNull();
    expect(backend.calls('POST /logout')).toHaveLength(1);
  });

  it('lỗi ProblemDetail hiện đúng câu của máy chủ', async () => {
    backend.routes['POST /classes'] = new Fail(402, 'Gói Miễn phí tối đa 2 lớp.');
    await backend.settle(
      api()
        .post('/classes')
        .catch(() => undefined),
    );
    expect(TestBed.inject(Toast).message()).toBe('Gói Miễn phí tối đa 2 lớp.');
  });
});

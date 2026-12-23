import { TestBed } from '@angular/core/testing';
import { FakeBackend, tenant } from '../../testing/backend';
import { Theme } from '../core/theme';

describe('Trang giao diện', () => {
  let backend: FakeBackend;
  const click = async (label: string) => {
    [...backend.page.querySelectorAll('button')]
      .find((b) => b.textContent!.includes(label))!
      .click();
    await backend.settle();
  };

  beforeEach(async () => {
    backend = await FakeBackend.create();
  });

  it('theme Pro chỉ xem thử, rời trang thì bỏ', async () => {
    await backend.open('/theme');
    const theme = TestBed.inject(Theme);
    await click('Anh đào');
    expect(theme.appearance().theme).toBe('anhdao');
    expect(theme.saved().theme).toBe('ngoc');
    await click('Tối');
    expect(theme.saved().mode).toBe('dark');
    expect(theme.appearance().theme).toBe('anhdao');
    await backend.open('/login');
    expect(theme.appearance().theme).toBe('ngoc');
  });

  it('mở dùng thử Pro trên máy chủ rồi lưu phần đang thử', async () => {
    await backend.signIn('owner');
    await backend.open('/appearance');
    await click('Anh đào');
    backend.routes['POST /tenant/trial'] = () => {
      backend.routes['GET /tenant'] = tenant({ pro: true, trialUsed: true });
      return null;
    };
    await click('Dùng thử 14 ngày');
    expect(backend.calls('POST /tenant/trial')).toHaveLength(1);
    expect(TestBed.inject(Theme).saved().theme).toBe('anhdao');
  });
});

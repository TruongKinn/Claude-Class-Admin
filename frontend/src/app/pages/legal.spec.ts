import { classRoom } from '../../testing/backend';
import { LegalData, legalStatus } from './legal-doc';

const data = (change: Partial<LegalData> = {}): LegalData => ({
  legal: {
    registered: true,
    address: 'a',
    phone: '1',
    place: 'p',
    mode: 'Trực tiếp',
    minutes: 90,
    published: '',
    report03Sent: false,
  },
  classes: [classRoom('A')],
  staff: [{ id: 's1', name: 'GV', job: '', level: 'x', major: 'y', unit: 'z', userId: null }],
  price: 150_000,
  ...change,
});

describe('Hồ sơ dạy thêm', () => {
  it('chưa có thông tin thì thiếu mục', () => {
    const status = legalStatus(data({ legal: null }));
    expect(status.ready).toBeLessThan(status.checks.length);
    expect(status.stale).toBe(false);
  });

  it('đủ mục, đăng rồi đổi học phí thì bản đăng cũ', () => {
    const status = legalStatus(data());
    expect(status.ready).toBe(status.checks.length);
    const legal = { ...data().legal!, published: status.signature };
    expect(legalStatus(data({ legal })).stale).toBe(false);
    expect(legalStatus(data({ legal, price: 200_000 })).stale).toBe(true);
  });
});

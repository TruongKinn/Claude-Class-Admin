import { TestBed } from '@angular/core/testing';
import { CenterStore } from '../core/center.store';
import { SchoolStore } from '../core/school.store';
import { legalStatus } from './legal-doc';

describe('Hồ sơ dạy thêm', () => {
  const stores = () => [TestBed.inject(SchoolStore), TestBed.inject(CenterStore)] as const;

  it('dữ liệu mẫu còn thiếu mục', () => {
    const status = legalStatus(...stores());
    expect(status.ready).toBeLessThan(status.checks.length);
    expect(status.stale).toBe(false);
  });

  it('đủ mục, đăng rồi đổi học phí thì bản đăng cũ', () => {
    const [school, center] = stores();
    center.updateLegal({ registered: true, address: 'a', phone: '1', place: 'p' });
    for (const s of center.staff()) {
      center.updateStaff(s.id, { level: 'x', major: 'y', unit: 'z' });
    }
    const status = legalStatus(school, center);
    expect(status.ready).toBe(status.checks.length);
    center.published.set(status.signature);
    expect(legalStatus(school, center).stale).toBe(false);
    school.setPrice(200_000);
    expect(legalStatus(school, center).stale).toBe(true);
  });
});

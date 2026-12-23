import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../app.routes';
import { CenterStore } from '../core/center.store';
import { Session } from '../core/session';

describe('Phân hệ trung tâm', () => {
  let harness: RouterTestingHarness;
  const page = () => harness.routeNativeElement as HTMLElement;
  const center = () => TestBed.inject(CenterStore);
  const type = (selector: string, value: string) => {
    const el = page().querySelector(selector) as HTMLInputElement;
    el.value = value;
    el.dispatchEvent(new Event('input'));
  };
  const submit = () => {
    page().querySelector('form')!.dispatchEvent(new Event('submit'));
    harness.detectChanges();
  };

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter(routes, withComponentInputBinding())],
    });
    TestBed.inject(Session).enter('owner');
    harness = await RouterTestingHarness.create();
  });

  it('chưa có Pro thì tuyển sinh bị khóa và không có nút thêm', async () => {
    await harness.navigateByUrl('/owner/leads');
    expect(page().textContent).toContain('Chức năng trả phí');
    expect(page().textContent).not.toContain('+ Thêm khách');
    expect(page().textContent).not.toContain('Khách 1');
  });

  it('có Pro thì ghi khoản chi, số có dấu chấm bị từ chối', async () => {
    center().upgrade(true);
    await harness.navigateByUrl('/owner/cash');
    type('[formControlName=name]', 'Phấn');
    type('[formControlName=amount]', '200.000');
    submit();
    expect(center().expenses().length).toBe(2);
    expect(page().querySelector('[role=alert]')).not.toBeNull();
    type('[formControlName=amount]', '200000');
    submit();
    expect(center().expenses().at(-1)?.amount).toBe(200000);
  });

  it('xếp buổi trùng phòng thì ở lại và báo lỗi', async () => {
    await harness.navigateByUrl('/owner/slots/new');
    const pick = (name: string, value: string) => {
      const el = page().querySelector(`[formControlName=${name}]`) as HTMLSelectElement;
      el.value = value;
      el.dispatchEvent(new Event('change'));
    };
    pick('day', 'T4');
    type('[formControlName=time]', '18:00');
    pick('room', 'Phòng 2');
    submit();
    expect(TestBed.inject(Router).url).toBe('/owner/slots/new');
    expect(page().textContent).toContain('Trùng phòng');
    expect(center().slots().length).toBe(2);
  });
});

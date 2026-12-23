import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CenterStore } from '../core/center.store';
import { Session } from '../core/session';
import { Theme } from '../core/theme';
import { AppearancePage } from './appearance';

describe('Trang giao diện', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  function setup() {
    const fixture = TestBed.createComponent(AppearancePage);
    fixture.detectChanges();
    const click = (label: string) => {
      const buttons = [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')];
      buttons.find((b) => b.textContent!.includes(label))!.click();
      fixture.detectChanges();
    };
    return { fixture, click, theme: TestBed.inject(Theme) };
  }

  it('theme Pro chỉ xem thử, rời trang thì bỏ', () => {
    const { fixture, click, theme } = setup();
    click('Anh đào');
    expect(theme.appearance().theme).toBe('anhdao');
    expect(theme.saved().theme).toBe('ngoc');
    // Lựa chọn miễn phí được lưu mà không mất phần đang thử.
    click('Tối');
    expect(theme.saved().mode).toBe('dark');
    expect(theme.appearance().theme).toBe('anhdao');
    fixture.destroy();
    expect(theme.appearance().theme).toBe('ngoc');
  });

  it('mở dùng thử Pro thì lưu phần đang thử', () => {
    TestBed.inject(Session).enter('owner');
    const { click, theme } = setup();
    click('Anh đào');
    click('Dùng thử 14 ngày');
    expect(TestBed.inject(CenterStore).pro()).toBe(true);
    expect(theme.saved().theme).toBe('anhdao');
  });
});

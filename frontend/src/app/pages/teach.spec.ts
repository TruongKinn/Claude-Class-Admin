import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../app.routes';
import { Role } from '../core/models';
import { Session } from '../core/session';
import { TeachingStore } from '../core/teaching.store';

describe('Giáo viên và học sinh', () => {
  let harness: RouterTestingHarness;
  const page = () => harness.routeNativeElement as HTMLElement;
  const url = () => TestBed.inject(Router).url;
  const button = (text: string) =>
    [...page().querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === text,
    ) as HTMLButtonElement;
  const type = (value: string) => {
    const el = page().querySelector('input') as HTMLInputElement;
    el.value = value;
    el.dispatchEvent(new Event('input'));
  };
  const open = async (role: Role, path: string) => {
    TestBed.inject(Session).enter(role);
    await harness.navigateByUrl(path);
  };

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter(routes, withComponentInputBinding())],
    });
    harness = await RouterTestingHarness.create();
  });

  it('học sinh nộp bài rồi giáo viên chấm', async () => {
    const teaching = TestBed.inject(TeachingStore);
    await open('student', '/student/hw/h1/submit');
    button('Nộp bài').click();
    await harness.fixture.whenStable();
    expect(page().querySelector('[role=alert]')).toBeTruthy();
    type('x = 1');
    button('Nộp bài').click();
    await harness.fixture.whenStable();
    expect(url()).toBe('/student/hw');
    await open('teacher', '/teacher/hw/h1/grade');
    page().querySelector<HTMLButtonElement>('[aria-label="Chấm 9 điểm cho Bình"]')!.click();
    expect(teaching.homeworkById('h1')?.subs['2']).toEqual({ answer: 'x = 1', score: 9 });
  });

  it('phụ huynh không xem được sổ liên lạc của học sinh khác', async () => {
    await open('parent', '/students/1/report');
    expect(page().textContent).toContain('Không tìm thấy học sinh');
    await harness.navigateByUrl('/students/2/report');
    expect(page().textContent).toContain('Bình');
  });

  it('gợi ý nhận xét bị khóa khi chưa có Pro', async () => {
    await open('teacher', '/students/2');
    page().querySelector<HTMLButtonElement>('button.ai')!.click();
    expect((page().querySelector('input') as HTMLInputElement).value).toBe('');
  });
});

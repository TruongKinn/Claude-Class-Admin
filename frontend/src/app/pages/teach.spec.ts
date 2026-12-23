import { FakeBackend, classRoom, student } from '../../testing/backend';

const homework = (submissions: object[] = []) => ({
  id: 'h1',
  classId: 'A',
  title: 'Bài 1',
  due: '2026-12-30',
  submissions,
});

describe('Giáo viên và học sinh', () => {
  let backend: FakeBackend;

  beforeEach(async () => {
    backend = await FakeBackend.create({
      'GET /students': [student('2')],
      'GET /classes': [classRoom('A')],
      'GET /marks': [],
      'GET /homeworks': [homework()],
    });
  });

  it('học sinh nộp bài', async () => {
    await backend.signIn('student');
    await backend.open('/student/hw/h1/submit');
    await backend.submit();
    expect(backend.page.querySelector('[role=alert]')).toBeTruthy();
    backend.type('input', 'x = 1');
    backend.routes['POST /homeworks/h1/submission'] = {};
    await backend.submit();
    expect(backend.calls('POST /homeworks/h1/submission')[0].body).toEqual({ answer: 'x = 1' });
    expect(backend.url).toBe('/student/hw');
  });

  it('giáo viên chấm bài', async () => {
    await backend.signIn('teacher');
    backend.routes['GET /homeworks'] = [
      homework([{ studentId: '2', answer: 'x', score: null }]),
    ];
    backend.routes['PUT /homeworks/h1/submissions/2/score'] = null;
    await backend.open('/teacher/hw/h1/grade');
    backend.page.querySelector<HTMLButtonElement>('[aria-label="Chấm 9 điểm cho HS 2"]')!.click();
    await backend.settle();
    expect(backend.calls('PUT /homeworks/h1/submissions/2/score')[0].body).toEqual({ score: 9 });
  });

  it('phụ huynh không xem được sổ liên lạc của học sinh máy chủ không trả về', async () => {
    await backend.signIn('parent');
    await backend.open('/students/1/report');
    expect(backend.page.textContent).toContain('Không tìm thấy học sinh');
  });
});

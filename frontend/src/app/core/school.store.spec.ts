import { TestBed } from '@angular/core/testing';
import { paymentStatus } from './models';
import { SchoolStore } from './school.store';

describe('SchoolStore', () => {
  let store: SchoolStore;
  beforeEach(() => (store = TestBed.inject(SchoolStore)));

  it('tính học phí theo số buổi và chia đúng đã thu / còn phải thu', () => {
    // Đã đóng: An 8 + Dũng 8 buổi. Chưa xong: Bình 8 + Chi 6 + Hà 7 buổi.
    expect(store.collected()).toBe(16 * 150_000);
    expect(store.outstanding()).toBe(21 * 150_000);
  });

  it('khoản chờ xác nhận chỉ tính là đã thu sau khi xác nhận', () => {
    const before = store.collected();
    store.confirmPayment('5');
    expect(store.collected()).toBe(before + 7 * 150_000);
  });

  it('điểm danh chỉ đổi học sinh của lớp được lưu', () => {
    store.saveAttendance('A', new Set(['1', '4']));
    expect(store.studentsOf('A').map((s) => s.present)).toEqual([false, true, true]);
    expect(store.studentById('4')?.present).toBe(true);
  });

  it('buổi vắng vẫn tính học phí, lưu lại trong ngày không cộng thêm', () => {
    const day = new Date(2026, 11, 23);
    store.saveAttendance('A', new Set(['2']), day);
    store.saveAttendance('A', new Set(['2', '3']), day);
    expect(store.studentsOf('A').map((s) => s.sessions)).toEqual([9, 9, 7]);
    expect(store.studentById('4')?.sessions).toBe(8);
    store.saveAttendance('A', new Set(), new Date(2026, 11, 25));
    expect(store.studentById('2')?.sessions).toBe(10);
  });

  it('đã đóng rồi học thêm buổi mới thì chỉ nợ buổi mới', () => {
    const before = store.collected();
    store.saveAttendance('A', new Set(['1']));
    const an = () => store.studentById('1')!;
    expect(paymentStatus(an())).toBe('unpaid');
    expect(store.dueOf(an())).toBe(150_000);
    expect(store.collected()).toBe(before);
    expect(store.confirmPayment('1')).toBe(150_000);
    expect(paymentStatus(an())).toBe('paid');
    store.undoPayment('1');
    expect(store.dueOf(an())).toBe(150_000);
  });

  it('xác nhận chuyển khoản chỉ thu số buổi phụ huynh đã báo', () => {
    store.saveAttendance('B', new Set());
    expect(store.confirmPayment('5')).toBe(7 * 150_000);
    expect(store.dueOf(store.studentById('5')!)).toBe(150_000);
  });

  it('lớp và học sinh mới có id riêng', () => {
    const a = store.addClass({ name: 'C', days: ['T3'], time: '17:30', teacher: 'Giáo viên 1' });
    const b = store.addClass({ name: 'D', days: ['T5'], time: '17:30', teacher: 'Giáo viên 1' });
    expect(a).not.toBe(b);
    store.addStudent(a, 'Lan');
    expect(store.studentsOf(a).map((s) => s.name)).toEqual(['Lan']);
    expect(store.studentsOf(b)).toEqual([]);
  });
});

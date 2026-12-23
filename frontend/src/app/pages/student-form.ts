import { Component, computed, inject, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { SchoolStore } from '../core/school.store';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-student-form',
  imports: [ReactiveFormsModule, PageHeader],
  template: `
    @if (classRoom(); as c) {
      <app-page-header heading="Thêm học sinh" [sub]="c.name" [back]="'/owner/classes/' + c.id" />
      <form class="card form" (submit)="$event.preventDefault(); save()">
        <label class="field"
          >Họ tên học sinh
          <input [formControl]="name" placeholder="Tên học sinh" autocomplete="off" />
        </label>
        @if (error()) {
          <p class="error" role="alert">{{ error() }}</p>
        }
        <button type="submit" class="btn primary">Lưu học sinh</button>
      </form>
    } @else {
      <app-page-header
        heading="Không tìm thấy lớp"
        sub="Lớp này không còn trong danh sách."
        back="/owner/classes"
      />
    }
  `,
})
export class StudentForm {
  private readonly store = inject(SchoolStore);
  private readonly router = inject(Router);
  private readonly toast = inject(Toast);
  readonly classId = input.required<string>();
  protected readonly classRoom = computed(() => this.store.classById(this.classId()));
  protected readonly name = new FormControl('', { nonNullable: true });
  protected readonly error = signal('');

  protected save(): void {
    const name = this.name.value.trim();
    if (!name) {
      this.error.set('Vui lòng nhập họ tên học sinh.');
      return;
    }
    this.store.addStudent(this.classId(), name);
    this.toast.show(`Đã thêm ${name}.`);
    this.router.navigate(['/owner/classes', this.classId()]);
  }
}

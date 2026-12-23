import { Component, inject } from '@angular/core';
import { TPipe } from '../core/i18n/i18n';
import { SchoolStore } from '../core/school.store';

/** Phụ huynh có nhiều con thì chọn con đang xem. */
@Component({
  selector: 'app-child-picker',
  imports: [TPipe],
  template: `
    @if (store.students.value().length > 1) {
      <div class="actions" role="group" [attr.aria-label]="'Chọn con' | t">
        @for (s of store.students.value(); track s.id) {
          <button
            type="button"
            class="pill"
            [attr.aria-pressed]="store.child()?.id === s.id"
            (click)="store.childId.set(s.id)"
          >
            {{ s.name }}
          </button>
        }
      </div>
    }
  `,
})
export class ChildPicker {
  protected readonly store = inject(SchoolStore);
}

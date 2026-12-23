import { Component, computed, input } from '@angular/core';

const PATHS = {
  home: 'M3 11l9-8 9 8M5 10v10h14V10',
  classes: 'M4 5h7v15H4zM13 5h7v15h-7z',
  fees: 'M3 6h18v13H3zM3 10h18M15 15h3',
  palette:
    'M12 3a9 9 0 100 18c1.5 0 2-1 1.5-2.2-.5-1.3.3-2.3 1.7-2.3H18a3 3 0 003-3C21 7.500 17 3 12 3zM7.500 12h.01M9.500 7.500h.01M14.500 7.500h.01',
  sun: 'M12 17a5 5 0 100-10 5 5 0 000 10zM12 1v3M12 20v3M4 4l2 2M18 18l2 2M1 12h3M20 12h3M4 20l2-2M18 6l2-2',
  moon: 'M20 14A8 8 0 1110 4a7 7 0 0010 10z',
};
export type IconName = keyof typeof PATHS;

@Component({
  selector: 'app-icon',
  template: `
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <path [attr.d]="path()" />
    </svg>
  `,
  styles: ':host { display: inline-flex; flex: none; }',
})
export class Icon {
  readonly name = input.required<IconName>();
  protected readonly path = computed(() => PATHS[this.name()]);
}

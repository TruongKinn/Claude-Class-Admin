import { Component, computed, input } from '@angular/core';

const PATHS = {
  home: 'M3 11l9-8 9 8M5 10v10h14V10',
  classes: 'M4 5h7v15H4zM13 5h7v15h-7z',
  fees: 'M3 6h18v13H3zM3 10h18M15 15h3',
  legal: 'M6 3h9l4 4v14H6zM9 14l2 2 4-4',
  more: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  hw: 'M5 3h11l3 3v15H5zM9 11h6M9 15h6',
  leaves: 'M4 5h16v16H4zM4 10h16M9 2v5M15 2v5',
  report03: 'M6 3h9l4 4v14H6zM9 12h6M9 16h6',
  fee: 'M3 6h18v13H3zM3 10h18',
  notices: 'M6 17V10a6 6 0 0112 0v7l2 2H4zM10 22h4',
  scores: 'M12 3l3 6 6 1-4.5 4 1 6-5.5-3-5.5 3 1-6L3 10l6-1z',
  study: 'M4 5h7v15H4zM13 5h7v15h-7z',
  tenants: 'M4 21V7l8-4 8 4v14M9 21v-6h6v6',
  subs: 'M3 6h18v13H3zM3 10h18',
  collect: 'M12 3v18M16.5 7H10a2.5 2.5 0 000 5h4a2.5 2.5 0 010 5H7',
  risk: 'M12 3l10 18H2zM12 10v5M12 18h.01',
  status: 'M9 4h6v3H9zM9 5H5v16h14V5h-4M9 14l2 2 4-4',
  globe: 'M12 21a9 9 0 100-18 9 9 0 000 18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  leads: 'M10 12a4 4 0 100-8 4 4 0 000 8zM3 21c1-4 4-6 7-6s6 2 7 6M19 8v6M16 11h6',
  rooms: 'M5 21V3h11v18M16 21h4M3 21h13M12 12h.01',
  staff:
    'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2 20c1-4 4-5 7-5s6 1 7 5M16 4a3.5 3.5 0 010 7M18 15c2 .5 3.5 2 4 5',
  report: 'M4 20V11M10 20V4M16 20v-7M2 20h20',
  bills: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  pay: 'M3 7h16v13H3zM3 7l12-4v4M19 11h2v5h-2a2.5 2.5 0 010-5z',
  cash: 'M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4',
  plan: 'M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z',
  bank: 'M12 21a9 9 0 100-18 9 9 0 000 18zM9.5 9a2.5 2.5 0 115 0c0 2-2.5 2-2.5 4M12 17h.01',
  exams: 'M14 4l6 6L9 21H3v-6zM12 6l6 6',
  marks: 'M4 4h16v16H4zM4 10h16M4 15h16M10 4v16',
  docs: 'M3 6h6l2 2h10v11H3z',
  down: 'M6 9l6 6 6-6',
  right: 'M9 6l6 6-6 6',
  check: 'M5 12l5 5L19 7',
  lock: 'M6 11h12v10H6zM8 11V7a4 4 0 018 0v4',
  palette:
    'M12 3a9 9 0 100 18c1.5 0 2-1 1.5-2.2-.5-1.3.3-2.3 1.7-2.3H18a3 3 0 003-3C21 7.5 17 3 12 3zM7.5 12h.01M9.5 7.5h.01M14.5 7.5h.01',
  sun: 'M12 17a5 5 0 100-10 5 5 0 000 10zM12 1v3M12 20v3M4 4l2 2M18 18l2 2M1 12h3M20 12h3M4 20l2-2M18 6l2-2',
  moon: 'M20 14A8 8 0 1110 4a7 7 0 0010 10z',
};
export type IconName = keyof typeof PATHS;

@Component({
  selector: 'app-icon',
  template: `
    <svg
      aria-hidden="true"
      [attr.width]="size()"
      [attr.height]="size()"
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
  readonly size = input(20);
  protected readonly path = computed(() => PATHS[this.name()]);
}

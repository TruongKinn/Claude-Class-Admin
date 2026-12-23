import { Component } from '@angular/core';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-parent-leave',
  imports: [PageHeader],
  template: '<app-page-header heading="Xin nghỉ" />',
})
export class ParentLeave {}

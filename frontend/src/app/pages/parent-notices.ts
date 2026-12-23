import { Component } from '@angular/core';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-parent-notices',
  imports: [PageHeader],
  template: '<app-page-header heading="Thông báo" />',
})
export class ParentNotices {}

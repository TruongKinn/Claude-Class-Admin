import { Component } from '@angular/core';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-report',
  imports: [PageHeader],
  template: '<app-page-header heading="Báo cáo" />',
})
export class Report {}

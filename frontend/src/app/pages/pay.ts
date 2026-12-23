import { Component } from '@angular/core';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-pay',
  imports: [PageHeader],
  template: '<app-page-header heading="Lương giáo viên" />',
})
export class Pay {}

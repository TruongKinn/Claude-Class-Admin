import { Component } from '@angular/core';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-staff',
  imports: [PageHeader],
  template: '<app-page-header heading="Nhân sự" />',
})
export class StaffList {}

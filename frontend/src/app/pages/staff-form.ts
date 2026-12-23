import { Component } from '@angular/core';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-staff-form',
  imports: [PageHeader],
  template: '<app-page-header heading="Thêm giáo viên" />',
})
export class StaffForm {}

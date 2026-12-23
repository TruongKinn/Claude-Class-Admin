import { Component } from '@angular/core';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-student-home',
  imports: [PageHeader],
  template: '<app-page-header heading="Lịch học" />',
})
export class StudentHome {}

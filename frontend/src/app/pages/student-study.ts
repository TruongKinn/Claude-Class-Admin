import { Component } from '@angular/core';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-student-study',
  imports: [PageHeader],
  template: '<app-page-header heading="Học liệu" />',
})
export class StudentStudy {}

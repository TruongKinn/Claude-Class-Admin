import { Component } from '@angular/core';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-student-report',
  imports: [PageHeader],
  template: '<app-page-header heading="Sổ liên lạc" />',
})
export class StudentReport {}

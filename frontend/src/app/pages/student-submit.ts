import { Component } from '@angular/core';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-student-submit',
  imports: [PageHeader],
  template: '<app-page-header heading="Nộp bài" />',
})
export class StudentSubmit {}

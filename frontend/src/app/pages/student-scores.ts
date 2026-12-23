import { Component } from '@angular/core';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-student-scores',
  imports: [PageHeader],
  template: '<app-page-header heading="Điểm số" />',
})
export class StudentScores {}

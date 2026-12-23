import { Component } from '@angular/core';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-exams',
  imports: [PageHeader],
  template: '<app-page-header heading="Đề thi" />',
})
export class Exams {}

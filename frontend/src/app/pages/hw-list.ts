import { Component } from '@angular/core';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-hw-list',
  imports: [PageHeader],
  template: '<app-page-header heading="Bài tập" />',
})
export class HwList {}

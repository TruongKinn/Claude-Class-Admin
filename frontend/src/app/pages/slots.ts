import { Component } from '@angular/core';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-slots',
  imports: [PageHeader],
  template: '<app-page-header heading="Thời khóa biểu" />',
})
export class Slots {}

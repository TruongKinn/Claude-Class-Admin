import { Component } from '@angular/core';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-leaves',
  imports: [PageHeader],
  template: '<app-page-header heading="Đơn xin nghỉ" />',
})
export class Leaves {}

import { Component } from '@angular/core';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-bank',
  imports: [PageHeader],
  template: '<app-page-header heading="Ngân hàng câu hỏi" />',
})
export class Bank {}

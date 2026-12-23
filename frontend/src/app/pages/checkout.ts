import { Component } from '@angular/core';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-checkout',
  imports: [PageHeader],
  template: '<app-page-header heading="Thanh toán gói Pro" />',
})
export class Checkout {}

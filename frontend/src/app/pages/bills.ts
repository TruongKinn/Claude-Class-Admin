import { Component } from '@angular/core';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-bills',
  imports: [PageHeader],
  template: '<app-page-header heading="Hóa đơn" />',
})
export class Bills {}

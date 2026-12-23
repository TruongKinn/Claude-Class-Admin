import { Component } from '@angular/core';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-parent-fee',
  imports: [PageHeader],
  template: '<app-page-header heading="Học phí" />',
})
export class ParentFee {}

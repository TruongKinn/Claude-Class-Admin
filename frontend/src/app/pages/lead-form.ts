import { Component } from '@angular/core';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-lead-form',
  imports: [PageHeader],
  template: '<app-page-header heading="Thêm khách quan tâm" />',
})
export class LeadForm {}

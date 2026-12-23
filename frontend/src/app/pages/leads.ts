import { Component } from '@angular/core';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-leads',
  imports: [PageHeader],
  template: '<app-page-header heading="Tuyển sinh" />',
})
export class Leads {}

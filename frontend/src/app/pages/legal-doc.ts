import { Component } from '@angular/core';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-legal-doc',
  imports: [PageHeader],
  template: '<app-page-header heading="Bản công khai" />',
})
export class LegalDoc {}

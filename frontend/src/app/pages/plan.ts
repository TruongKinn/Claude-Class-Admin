import { Component } from '@angular/core';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-plan',
  imports: [PageHeader],
  template: '<app-page-header heading="Gói Pro" />',
})
export class Plan {}

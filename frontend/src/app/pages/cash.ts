import { Component } from '@angular/core';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-cash',
  imports: [PageHeader],
  template: '<app-page-header heading="Thu chi" />',
})
export class Cash {}

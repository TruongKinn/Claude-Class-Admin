import { Component } from '@angular/core';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-more',
  imports: [PageHeader],
  template: '<app-page-header heading="Phân hệ" />',
})
export class More {}

import { Component } from '@angular/core';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-parent-home',
  imports: [PageHeader],
  template: '<app-page-header heading="Con của bạn" />',
})
export class ParentHome {}

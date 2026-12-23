import { Component } from '@angular/core';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-docs',
  imports: [PageHeader],
  template: '<app-page-header heading="Tài liệu" />',
})
export class Docs {}

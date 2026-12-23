import { Component } from '@angular/core';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-admin-home',
  imports: [PageHeader],
  template: '<app-page-header heading="Nền tảng" />',
})
export class AdminHome {}

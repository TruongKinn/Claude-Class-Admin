import { Component } from '@angular/core';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-legal',
  imports: [PageHeader],
  template: '<app-page-header heading="Hồ sơ dạy thêm" />',
})
export class Legal {}

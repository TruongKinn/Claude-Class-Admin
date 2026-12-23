import { Component } from '@angular/core';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-rooms',
  imports: [PageHeader],
  template: '<app-page-header heading="Phòng học" />',
})
export class Rooms {}

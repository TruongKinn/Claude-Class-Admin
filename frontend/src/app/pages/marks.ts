import { Component } from '@angular/core';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-marks',
  imports: [PageHeader],
  template: '<app-page-header heading="Sổ điểm" />',
})
export class Marks {}

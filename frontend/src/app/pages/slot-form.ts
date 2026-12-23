import { Component } from '@angular/core';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-slot-form',
  imports: [PageHeader],
  template: '<app-page-header heading="Xếp buổi học" />',
})
export class SlotForm {}

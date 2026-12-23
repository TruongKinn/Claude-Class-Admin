import { Component } from '@angular/core';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-tenant-form',
  imports: [PageHeader],
  template: '<app-page-header heading="Đăng ký trung tâm" />',
})
export class TenantForm {}

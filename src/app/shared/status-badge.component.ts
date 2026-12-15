import { Component, input } from '@angular/core';
import { AppointmentStatus } from '../models';

@Component({
  selector: 'app-status-badge',
  template: `<span class="badge" [class]="'status-' + status()">{{ label() }}</span>`,
})
export class StatusBadgeComponent {
  readonly status = input.required<AppointmentStatus>();
  protected label(): string {
    return this.status().replace('_', ' ');
  }
}

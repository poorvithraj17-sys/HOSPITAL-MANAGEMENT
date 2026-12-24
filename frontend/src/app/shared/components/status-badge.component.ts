import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  template: `
    <span class="badge rounded-pill px-2 py-1 fw-medium" [class]="badgeClass">
      {{ displayLabel }}
    </span>
  `
})
export class StatusBadgeComponent {
  @Input({ required: true }) status!: string | boolean;
  @Input() trueLabel = 'ACTIVE';
  @Input() falseLabel = 'INACTIVE';

  get displayLabel(): string {
    if (typeof this.status === 'boolean') {
      return this.status ? this.trueLabel : this.falseLabel;
    }
    return this.status;
  }

  get badgeClass(): string {
    const val = typeof this.status === 'boolean' ? (this.status ? 'ACTIVE' : 'INACTIVE') : this.status;
    switch (val) {
      case 'AVAILABLE':
      case 'ACTIVE':
      case 'COMPLETED':
        return 'text-bg-success';
      case 'SCHEDULED':
      case 'BOOKED':
        return 'text-bg-primary';
      case 'RESCHEDULED':
        return 'text-bg-warning text-dark';
      case 'BLOCKED':
      case 'INACTIVE':
        return 'text-bg-secondary';
      case 'CANCELLED':
        return 'text-bg-danger';
      default:
        return 'text-bg-light text-dark border';
    }
  }
}

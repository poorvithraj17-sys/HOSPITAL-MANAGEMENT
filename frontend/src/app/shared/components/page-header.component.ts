import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-page-header',
  standalone: true,
  template: `
    <div class="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-2 mb-4">
      <div>
        <h2 class="h4 fw-bold mb-1 text-dark">
          @if (icon) {
            <i [class]="'bi ' + icon + ' me-2 text-primary'"></i>
          }
          {{ title }}
        </h2>
        @if (subtitle) {
          <p class="text-muted small mb-0">{{ subtitle }}</p>
        }
      </div>
      <div class="d-flex gap-2 align-items-center">
        <ng-content />
      </div>
    </div>
  `
})
export class PageHeaderComponent {
  @Input({ required: true }) title!: string;
  @Input() subtitle = '';
  @Input() icon = '';
}

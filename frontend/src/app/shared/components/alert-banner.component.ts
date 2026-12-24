import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-alert-banner',
  standalone: true,
  template: `
    @if (loading) {
      <div class="alert alert-light border d-flex align-items-center gap-2 py-2" role="status">
        <span class="spinner-border spinner-border-sm text-primary"></span>
        <span>{{ loadingText }}</span>
      </div>
    }
    @if (errorMessage) {
      <div class="alert alert-danger alert-dismissible fade show d-flex align-items-center gap-2" role="alert">
        <i class="bi bi-x-circle-fill"></i>
        <div class="flex-grow-1">{{ errorMessage }}</div>
        <button type="button" class="btn-close" aria-label="Close" (click)="clearError.emit()"></button>
      </div>
    }
    @if (successMessage) {
      <div class="alert alert-success alert-dismissible fade show d-flex align-items-center gap-2" role="alert">
        <i class="bi bi-check-circle-fill"></i>
        <div class="flex-grow-1">{{ successMessage }}</div>
        <button type="button" class="btn-close" aria-label="Close" (click)="clearSuccess.emit()"></button>
      </div>
    }
  `
})
export class AlertBannerComponent {
  @Input() loading = false;
  @Input() loadingText = 'Loading records from server...';
  @Input() errorMessage = '';
  @Input() successMessage = '';

  @Output() clearError = new EventEmitter<void>();
  @Output() clearSuccess = new EventEmitter<void>();
}

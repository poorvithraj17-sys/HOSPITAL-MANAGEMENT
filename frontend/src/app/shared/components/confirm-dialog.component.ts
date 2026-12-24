import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  template: `
    @if (open) {
      <div class="modal d-block" tabindex="-1" style="background-color: rgba(15, 23, 42, 0.55);" role="dialog" aria-modal="true">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content border-0 shadow-lg">
            <div class="modal-header">
              <h5 class="modal-title fw-semibold">
                <i class="bi bi-exclamation-triangle-fill text-warning me-2"></i>
                {{ title }}
              </h5>
              <button type="button" class="btn-close" aria-label="Close" (click)="cancelled.emit()"></button>
            </div>
            <div class="modal-body">
              <p class="mb-0 text-secondary">{{ message }}</p>
            </div>
            <div class="modal-footer bg-light">
              <button type="button" class="btn btn-outline-secondary" [disabled]="busy" (click)="cancelled.emit()">
                {{ cancelText }}
              </button>
              <button type="button" [class]="'btn ' + confirmButtonClass" [disabled]="busy" (click)="confirmed.emit()">
                @if (busy) {
                  <span class="spinner-border spinner-border-sm me-1"></span>
                }
                {{ confirmText }}
              </button>
            </div>
          </div>
        </div>
      </div>
    }
  `
})
export class ConfirmDialogComponent {
  @Input() open = false;
  @Input() title = 'Confirm Action';
  @Input() message = 'Are you sure you want to proceed?';
  @Input() confirmText = 'Confirm';
  @Input() cancelText = 'Cancel';
  @Input() confirmButtonClass = 'btn-danger';
  @Input() busy = false;

  @Output() confirmed = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();
}

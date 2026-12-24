import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl, FormBuilder, FormsModule, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { AvailabilitySlot, AvailabilitySlotRequest, Doctor, SlotStatus } from '../../core/models/clinic.models';
import { AvailabilitySlotService } from '../../core/services/availability-slot.service';
import { DoctorService } from '../../core/services/doctor.service';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';

function timeRangeValidator(group: AbstractControl): ValidationErrors | null {
  const start = group.get('startTime')?.value;
  const end = group.get('endTime')?.value;
  if (!start || !end) return null;
  return end > start ? null : { invalidTimeRange: true };
}

@Component({
  selector: 'app-slots',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    PageHeaderComponent,
    AlertBannerComponent,
    StatusBadgeComponent,
    ConfirmDialogComponent
  ],
  template: `
    <app-page-header
      title="Doctor Availability Slots"
      subtitle="Define and maintain daily consultation slots for active doctors."
      icon="bi-clock-history"
    >
      <button class="btn btn-clinic-primary btn-sm" (click)="startCreate()">
        <i class="bi bi-plus-lg me-1"></i> New Slot
      </button>
    </app-page-header>

    <app-alert-banner
      [loading]="loading()"
      loadingText="Loading availability slots..."
      [errorMessage]="errorMessage()"
      [successMessage]="successMessage()"
      (clearError)="errorMessage.set('')"
      (clearSuccess)="successMessage.set('')"
    />

    <div class="row g-4">
      <div class="col-lg-8">
        <div class="clinic-card p-3">
          <div class="row g-2 mb-3">
            <div class="col-md-4">
              <select
                class="form-select form-select-sm"
                [ngModel]="doctorFilter()"
                (ngModelChange)="doctorFilter.set($event ? +$event : null); loadSlots()"
              >
                <option [ngValue]="null">All Doctors</option>
                @for (doc of doctors(); track doc.doctorId) {
                  <option [ngValue]="doc.doctorId">{{ doc.fullName }}</option>
                }
              </select>
            </div>
            <div class="col-md-4">
              <input
                type="date"
                class="form-control form-control-sm"
                [ngModel]="dateFilter()"
                (ngModelChange)="dateFilter.set($event); loadSlots()"
              />
            </div>
            <div class="col-md-3">
              <select
                class="form-select form-select-sm"
                [ngModel]="statusFilter()"
                (ngModelChange)="statusFilter.set($event); loadSlots()"
              >
                <option value="">All Slot Statuses</option>
                <option value="AVAILABLE">AVAILABLE</option>
                <option value="BOOKED">BOOKED</option>
                <option value="BLOCKED">BLOCKED</option>
              </select>
            </div>
            <div class="col-md-1 d-grid">
              <button class="btn btn-sm btn-outline-secondary" title="Clear Filters" (click)="clearFilters()">
                <i class="bi bi-x-lg"></i>
              </button>
            </div>
          </div>

          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Time Window</th>
                  <th>Doctor</th>
                  <th>Department</th>
                  <th>Status</th>
                  <th class="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                @if (slots().length === 0 && !loading()) {
                  <tr>
                    <td colspan="6" class="text-center text-muted py-4">No availability slots match your filter.</td>
                  </tr>
                }
                @for (slot of slots(); track slot.slotId) {
                  <tr>
                    <td class="fw-semibold text-nowrap">{{ slot.slotDate }}</td>
                    <td class="text-nowrap">{{ slot.startTime.slice(0, 5) }} - {{ slot.endTime.slice(0, 5) }}</td>
                    <td>
                      <div class="fw-medium">{{ slot.doctorName }}</div>
                      <div class="small text-muted">{{ slot.doctorCode }}</div>
                    </td>
                    <td class="small">{{ slot.departmentName }}</td>
                    <td><app-status-badge [status]="slot.slotStatus" /></td>
                    <td class="text-end text-nowrap">
                      @if (slot.slotStatus !== 'BOOKED') {
                        <button
                          class="btn btn-sm btn-outline-secondary me-1"
                          [title]="slot.slotStatus === 'AVAILABLE' ? 'Block Slot' : 'Make Available'"
                          (click)="toggleBlock(slot)"
                        >
                          <i [class]="slot.slotStatus === 'AVAILABLE' ? 'bi bi-slash-circle' : 'bi bi-check-circle'"></i>
                        </button>
                        <button class="btn btn-sm btn-outline-primary me-1" title="Edit" (click)="startEdit(slot)">
                          <i class="bi bi-pencil"></i>
                        </button>
                        <button class="btn btn-sm btn-outline-danger" title="Delete" (click)="deleteTarget.set(slot)">
                          <i class="bi bi-trash"></i>
                        </button>
                      } @else {
                        <span class="small text-muted fst-italic">Locked by booking</span>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Create / Edit Slot Form -->
      <div class="col-lg-4">
        <div class="clinic-card p-3">
          <h3 class="h6 fw-bold mb-3">{{ editingId() ? 'Edit Availability Slot' : 'Create Availability Slot' }}</h3>
          <form [formGroup]="form" (ngSubmit)="onSubmit()">
            <div class="mb-3">
              <label class="form-label" for="slotDoc">Doctor <span class="required-star">*</span></label>
              <select id="slotDoc" class="form-select" formControlName="doctorId">
                <option [ngValue]="0" disabled>Select doctor...</option>
                @for (doc of doctors(); track doc.doctorId) {
                  <option [ngValue]="doc.doctorId" [disabled]="!doc.active">
                    {{ doc.fullName }} ({{ doc.departmentName }}) {{ !doc.active ? '[Inactive]' : '' }}
                  </option>
                }
              </select>
              @if (hasError('doctorId')) {
                <div class="text-danger small mt-1">Please select an active doctor.</div>
              }
            </div>

            <div class="mb-3">
              <label class="form-label" for="slotDate">Slot Date <span class="required-star">*</span></label>
              <input id="slotDate" type="date" class="form-control" formControlName="slotDate" />
              @if (hasError('slotDate')) {
                <div class="text-danger small mt-1">Slot date is required.</div>
              }
            </div>

            <div class="row g-2 mb-3">
              <div class="col-6">
                <label class="form-label" for="slotStart">Start Time <span class="required-star">*</span></label>
                <input id="slotStart" type="time" class="form-control" formControlName="startTime" />
              </div>
              <div class="col-6">
                <label class="form-label" for="slotEnd">End Time <span class="required-star">*</span></label>
                <input id="slotEnd" type="time" class="form-control" formControlName="endTime" />
              </div>
              @if (form.errors?.['invalidTimeRange'] && (form.dirty || form.touched)) {
                <div class="col-12 text-danger small">End time must be after start time.</div>
              }
            </div>

            <div class="mb-3">
              <label class="form-label" for="slotStatus">Initial Status</label>
              <select id="slotStatus" class="form-select" formControlName="slotStatus">
                <option value="AVAILABLE">AVAILABLE</option>
                <option value="BLOCKED">BLOCKED</option>
              </select>
            </div>

            <div class="d-flex gap-2">
              <button type="submit" class="btn btn-clinic-primary flex-grow-1" [disabled]="saving()">
                @if (saving()) { <span class="spinner-border spinner-border-sm me-1"></span> }
                {{ editingId() ? 'Update Slot' : 'Create Slot' }}
              </button>
              @if (editingId()) {
                <button type="button" class="btn btn-outline-secondary" (click)="startCreate()">Cancel</button>
              }
            </div>
          </form>
        </div>
      </div>
    </div>

    <app-confirm-dialog
      [open]="!!deleteTarget()"
      title="Delete Availability Slot"
      [message]="'Delete slot on ' + (deleteTarget()?.slotDate || '') + ' (' + (deleteTarget()?.startTime?.slice(0, 5) || '') + ' - ' + (deleteTarget()?.endTime?.slice(0, 5) || '') + ')?'"
      confirmText="Delete Slot"
      [busy]="saving()"
      (confirmed)="confirmDelete()"
      (cancelled)="deleteTarget.set(null)"
    />
  `
})
export class SlotsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly slotService = inject(AvailabilitySlotService);
  private readonly doctorService = inject(DoctorService);

  readonly slots = signal<AvailabilitySlot[]>([]);
  readonly doctors = signal<Doctor[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');
  readonly doctorFilter = signal<number | null>(null);
  readonly dateFilter = signal('');
  readonly statusFilter = signal<SlotStatus | ''>('');
  readonly editingId = signal<number | null>(null);
  readonly deleteTarget = signal<AvailabilitySlot | null>(null);

  readonly form = this.fb.nonNullable.group(
    {
      doctorId: [0, [Validators.required, Validators.min(1)]],
      slotDate: [new Date().toISOString().slice(0, 10), [Validators.required]],
      startTime: ['09:00', [Validators.required]],
      endTime: ['09:30', [Validators.required]],
      slotStatus: ['AVAILABLE' as SlotStatus, [Validators.required]]
    },
    { validators: timeRangeValidator }
  );

  ngOnInit(): void {
    this.doctorService.getAll().subscribe({
      next: (list) => this.doctors.set(list),
      error: (err: Error) => this.errorMessage.set(err.message)
    });
    this.loadSlots();
  }

  loadSlots(): void {
    this.loading.set(true);
    this.slotService.getAll(this.doctorFilter(), this.dateFilter(), this.statusFilter()).subscribe({
      next: (list) => {
        this.slots.set(list);
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.errorMessage.set(err.message);
        this.loading.set(false);
      }
    });
  }

  clearFilters(): void {
    this.doctorFilter.set(null);
    this.dateFilter.set('');
    this.statusFilter.set('');
    this.loadSlots();
  }

  startCreate(): void {
    this.editingId.set(null);
    this.form.reset({
      doctorId: 0,
      slotDate: new Date().toISOString().slice(0, 10),
      startTime: '09:00',
      endTime: '09:30',
      slotStatus: 'AVAILABLE'
    });
  }

  startEdit(slot: AvailabilitySlot): void {
    this.editingId.set(slot.slotId);
    this.form.patchValue({
      doctorId: slot.doctorId,
      slotDate: slot.slotDate,
      startTime: slot.startTime.slice(0, 5),
      endTime: slot.endTime.slice(0, 5),
      slotStatus: slot.slotStatus
    });
  }

  toggleBlock(slot: AvailabilitySlot): void {
    const nextStatus: SlotStatus = slot.slotStatus === 'AVAILABLE' ? 'BLOCKED' : 'AVAILABLE';
    const payload: AvailabilitySlotRequest = {
      doctorId: slot.doctorId,
      slotDate: slot.slotDate,
      startTime: slot.startTime,
      endTime: slot.endTime,
      slotStatus: nextStatus
    };
    this.saving.set(true);
    this.slotService.update(slot.slotId, payload).subscribe({
      next: () => {
        this.saving.set(false);
        this.successMessage.set(`Slot status changed to ${nextStatus}.`);
        this.loadSlots();
      },
      error: (err: Error) => {
        this.saving.set(false);
        this.errorMessage.set(err.message);
      }
    });
  }

  hasError(field: keyof typeof this.form.controls): boolean {
    const ctrl = this.form.controls[field];
    return ctrl.invalid && (ctrl.dirty || ctrl.touched);
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    const raw = this.form.getRawValue();
    const payload: AvailabilitySlotRequest = {
      ...raw,
      startTime: raw.startTime.length === 5 ? `${raw.startTime}:00` : raw.startTime,
      endTime: raw.endTime.length === 5 ? `${raw.endTime}:00` : raw.endTime
    };

    const id = this.editingId();
    const req$ = id ? this.slotService.update(id, payload) : this.slotService.create(payload);

    req$.subscribe({
      next: () => {
        this.saving.set(false);
        this.successMessage.set(`Availability slot ${id ? 'updated' : 'created'} successfully.`);
        this.startCreate();
        this.loadSlots();
      },
      error: (err: Error) => {
        this.saving.set(false);
        this.errorMessage.set(err.message);
      }
    });
  }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target) return;

    this.saving.set(true);
    this.errorMessage.set('');
    this.slotService.delete(target.slotId).subscribe({
      next: () => {
        this.saving.set(false);
        this.deleteTarget.set(null);
        this.successMessage.set('Availability slot deleted.');
        this.loadSlots();
      },
      error: (err: Error) => {
        this.saving.set(false);
        this.deleteTarget.set(null);
        this.errorMessage.set(err.message);
      }
    });
  }
}

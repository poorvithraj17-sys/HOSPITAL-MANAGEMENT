import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Appointment, AvailabilitySlot, Doctor } from '../../core/models/clinic.models';
import { AppointmentService } from '../../core/services/appointment.service';
import { AvailabilitySlotService } from '../../core/services/availability-slot.service';
import { DoctorService } from '../../core/services/doctor.service';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';

@Component({
  selector: 'app-appointment-detail',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    PageHeaderComponent,
    AlertBannerComponent,
    StatusBadgeComponent,
    ConfirmDialogComponent
  ],
  template: `
    <app-page-header
      [title]="'Appointment Detail ' + (appointment()?.appointmentNumber || '')"
      subtitle="Administrative booking record, slot assignment, and status controls."
      icon="bi-file-earmark-text"
    >
      <a routerLink="/appointments" class="btn btn-outline-secondary btn-sm">
        <i class="bi bi-arrow-left me-1"></i> Back to Appointments
      </a>
    </app-page-header>

    <app-alert-banner
      [loading]="loading()"
      loadingText="Loading appointment details..."
      [errorMessage]="errorMessage()"
      [successMessage]="successMessage()"
      (clearError)="errorMessage.set('')"
      (clearSuccess)="successMessage.set('')"
    />

    @if (appointment(); as appt) {
      <div class="row g-4">
        <div class="col-lg-7">
          <div class="clinic-card p-4">
            <div class="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom">
              <div>
                <div class="text-muted small">Appointment Number</div>
                <h3 class="h5 fw-bold mb-0">{{ appt.appointmentNumber }}</h3>
              </div>
              <app-status-badge [status]="appt.status" />
            </div>

            <div class="row g-3 small">
              <div class="col-sm-6">
                <div class="text-muted">Patient</div>
                <div class="fw-semibold">{{ appt.patientName }}</div>
                <div class="text-muted">{{ appt.patientCode }} · {{ appt.patientPhone }}</div>
              </div>
              <div class="col-sm-6">
                <div class="text-muted">Doctor &amp; Department</div>
                <div class="fw-semibold">{{ appt.doctorName }} ({{ appt.doctorCode }})</div>
                <div class="text-muted">{{ appt.departmentName }}</div>
              </div>
              <div class="col-sm-6">
                <div class="text-muted">Scheduled Date</div>
                <div class="fw-semibold">{{ appt.appointmentDate }}</div>
              </div>
              <div class="col-sm-6">
                <div class="text-muted">Reserved Slot Time</div>
                <div class="fw-semibold">{{ appt.startTime.slice(0, 5) }} - {{ appt.endTime.slice(0, 5) }} (Slot #{{ appt.slotId }})</div>
              </div>
              <div class="col-12">
                <div class="text-muted">Administrative Reason for Visit</div>
                <div class="p-2 bg-light rounded border mt-1">{{ appt.reasonForVisit }}</div>
              </div>
            </div>

            @if (appt.status === 'SCHEDULED' || appt.status === 'RESCHEDULED') {
              <div class="d-flex flex-wrap gap-2 mt-4 pt-3 border-top">
                <button class="btn btn-success btn-sm" [disabled]="saving()" (click)="markCompleted()">
                  <i class="bi bi-check2-all me-1"></i> Mark Completed
                </button>
                <button class="btn btn-danger btn-sm" [disabled]="saving()" (click)="confirmCancelOpen.set(true)">
                  <i class="bi bi-x-circle me-1"></i> Cancel Appointment
                </button>
              </div>
            }
          </div>
        </div>

        <div class="col-lg-5">
          @if (appt.status === 'SCHEDULED' || appt.status === 'RESCHEDULED') {
            <div class="clinic-card p-4">
              <h4 class="h6 fw-bold mb-3">
                <i class="bi bi-arrow-repeat text-warning me-2"></i>Reschedule Appointment
              </h4>
              <form [formGroup]="rescheduleForm" (ngSubmit)="onReschedule()">
                <div class="mb-2">
                  <label class="form-label" for="detDoc">Doctor</label>
                  <select id="detDoc" class="form-select" formControlName="doctorId" (change)="loadAvailableSlots()">
                    @for (doc of doctors(); track doc.doctorId) {
                      <option [ngValue]="doc.doctorId">{{ doc.fullName }} ({{ doc.departmentName }})</option>
                    }
                  </select>
                </div>

                <div class="mb-2">
                  <label class="form-label" for="detSlot">New Available Slot <span class="required-star">*</span></label>
                  <select id="detSlot" class="form-select" formControlName="slotId">
                    <option [ngValue]="0" disabled>Select an open slot...</option>
                    @for (s of availableSlots(); track s.slotId) {
                      <option [ngValue]="s.slotId">{{ s.slotDate }} | {{ s.startTime.slice(0, 5) }} - {{ s.endTime.slice(0, 5) }}</option>
                    }
                  </select>
                </div>

                <div class="mb-3">
                  <label class="form-label" for="detReason">Reason for Visit</label>
                  <input id="detReason" type="text" class="form-control" formControlName="reasonForVisit" />
                </div>

                <button type="submit" class="btn btn-warning w-100" [disabled]="saving() || rescheduleForm.invalid">
                  @if (saving()) { <span class="spinner-border spinner-border-sm me-1"></span> }
                  Reschedule &amp; Release Current Slot
                </button>
              </form>
            </div>
          } @else {
            <div class="clinic-card p-4">
              <h4 class="h6 fw-bold mb-2">Record Status: {{ appt.status }}</h4>
              <p class="small text-muted mb-3">
                Completed or cancelled appointments cannot be rescheduled. You may return to the schedule or delete this record.
              </p>
              <button class="btn btn-outline-danger btn-sm" (click)="confirmDeleteOpen.set(true)">
                <i class="bi bi-trash me-1"></i> Delete Record
              </button>
            </div>
          }
        </div>
      </div>
    }

    <app-confirm-dialog
      [open]="confirmCancelOpen()"
      title="Cancel Appointment"
      message="Cancel this appointment and release the reserved availability slot?"
      confirmText="Cancel Appointment"
      [busy]="saving()"
      (confirmed)="confirmCancel()"
      (cancelled)="confirmCancelOpen.set(false)"
    />

    <app-confirm-dialog
      [open]="confirmDeleteOpen()"
      title="Delete Appointment Record"
      message="Permanently delete this appointment record?"
      confirmText="Delete"
      [busy]="saving()"
      (confirmed)="confirmDelete()"
      (cancelled)="confirmDeleteOpen.set(false)"
    />
  `
})
export class AppointmentDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  private readonly appointmentService = inject(AppointmentService);
  private readonly slotService = inject(AvailabilitySlotService);
  private readonly doctorService = inject(DoctorService);

  readonly appointment = signal<Appointment | null>(null);
  readonly doctors = signal<Doctor[]>([]);
  readonly availableSlots = signal<AvailabilitySlot[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');
  readonly confirmCancelOpen = signal(false);
  readonly confirmDeleteOpen = signal(false);

  readonly rescheduleForm = this.fb.nonNullable.group({
    doctorId: [0, [Validators.required, Validators.min(1)]],
    slotId: [0, [Validators.required, Validators.min(1)]],
    reasonForVisit: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(255)]]
  });

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.doctorService.getAll('', null, true).subscribe({
      next: (docs) => this.doctors.set(docs),
      error: (err: Error) => this.errorMessage.set(err.message)
    });
    this.loadAppointment(id);
  }

  loadAppointment(id: number): void {
    this.loading.set(true);
    this.appointmentService.getById(id).subscribe({
      next: (appt) => {
        this.appointment.set(appt);
        this.rescheduleForm.patchValue({
          doctorId: appt.doctorId,
          slotId: 0,
          reasonForVisit: appt.reasonForVisit
        });
        this.loadAvailableSlots();
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.errorMessage.set(err.message);
        this.loading.set(false);
      }
    });
  }

  loadAvailableSlots(): void {
    const docId = this.rescheduleForm.controls.doctorId.value;
    if (!docId) return;
    this.rescheduleForm.controls.slotId.setValue(0);
    this.slotService.getAll(docId, '', 'AVAILABLE').subscribe({
      next: (slots) => this.availableSlots.set(slots),
      error: (err: Error) => this.errorMessage.set(err.message)
    });
  }

  onReschedule(): void {
    const appt = this.appointment();
    if (!appt || this.rescheduleForm.invalid) return;

    this.saving.set(true);
    this.errorMessage.set('');
    const { doctorId, slotId, reasonForVisit } = this.rescheduleForm.getRawValue();
    this.appointmentService.reschedule(appt.appointmentId, slotId, doctorId, reasonForVisit).subscribe({
      next: (updated) => {
        this.saving.set(false);
        this.appointment.set(updated);
        this.successMessage.set('Appointment rescheduled and previous slot released.');
        this.loadAvailableSlots();
      },
      error: (err: Error) => {
        this.saving.set(false);
        this.errorMessage.set(err.message);
      }
    });
  }

  markCompleted(): void {
    const appt = this.appointment();
    if (!appt) return;
    this.saving.set(true);
    this.appointmentService.complete(appt.appointmentId).subscribe({
      next: (updated) => {
        this.saving.set(false);
        this.appointment.set(updated);
        this.successMessage.set('Appointment marked as COMPLETED.');
      },
      error: (err: Error) => {
        this.saving.set(false);
        this.errorMessage.set(err.message);
      }
    });
  }

  confirmCancel(): void {
    const appt = this.appointment();
    if (!appt) return;
    this.saving.set(true);
    this.appointmentService.cancel(appt.appointmentId).subscribe({
      next: (updated) => {
        this.saving.set(false);
        this.confirmCancelOpen.set(false);
        this.appointment.set(updated);
        this.successMessage.set('Appointment cancelled and slot released.');
      },
      error: (err: Error) => {
        this.saving.set(false);
        this.confirmCancelOpen.set(false);
        this.errorMessage.set(err.message);
      }
    });
  }

  confirmDelete(): void {
    const appt = this.appointment();
    if (!appt) return;
    this.saving.set(true);
    this.appointmentService.delete(appt.appointmentId).subscribe({
      next: () => {
        this.saving.set(false);
        this.router.navigate(['/appointments']);
      },
      error: (err: Error) => {
        this.saving.set(false);
        this.confirmDeleteOpen.set(false);
        this.errorMessage.set(err.message);
      }
    });
  }
}

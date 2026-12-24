import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  Appointment,
  AppointmentRequest,
  AppointmentStatus,
  AvailabilitySlot,
  Doctor,
  Patient
} from '../../core/models/clinic.models';
import { AppointmentService } from '../../core/services/appointment.service';
import { AvailabilitySlotService } from '../../core/services/availability-slot.service';
import { DoctorService } from '../../core/services/doctor.service';
import { PatientService } from '../../core/services/patient.service';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';

@Component({
  selector: 'app-appointments',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterLink,
    PageHeaderComponent,
    AlertBannerComponent,
    StatusBadgeComponent,
    ConfirmDialogComponent
  ],
  template: `
    <app-page-header
      title="Appointment Scheduling &amp; Daily Register"
      subtitle="Book outpatient visits, prevent slot conflicts, reschedule across open slots, or cancel bookings."
      icon="bi-calendar2-check"
    >
      <button class="btn btn-outline-secondary btn-sm" (click)="clearFilters()">
        <i class="bi bi-arrow-clockwise me-1"></i> Reset Filters
      </button>
    </app-page-header>

    <app-alert-banner
      [loading]="loading()"
      loadingText="Loading appointments..."
      [errorMessage]="errorMessage()"
      [successMessage]="successMessage()"
      (clearError)="errorMessage.set('')"
      (clearSuccess)="successMessage.set('')"
    />

    <div class="row g-4">
      <!-- Schedule & Filter Table -->
      <div class="col-lg-8">
        <div class="clinic-card p-3">
          <div class="row g-2 mb-3">
            <div class="col-md-3">
              <input
                type="date"
                class="form-control form-control-sm"
                [ngModel]="dateFilter()"
                (ngModelChange)="dateFilter.set($event); loadAppointments()"
                title="Filter by Appointment Date"
              />
            </div>
            <div class="col-md-3">
              <select
                class="form-select form-select-sm"
                [ngModel]="doctorFilter()"
                (ngModelChange)="doctorFilter.set($event ? +$event : null); loadAppointments()"
              >
                <option [ngValue]="null">All Doctors</option>
                @for (doc of doctors(); track doc.doctorId) {
                  <option [ngValue]="doc.doctorId">{{ doc.fullName }}</option>
                }
              </select>
            </div>
            <div class="col-md-3">
              <select
                class="form-select form-select-sm"
                [ngModel]="statusFilter()"
                (ngModelChange)="statusFilter.set($event); loadAppointments()"
              >
                <option value="">All Statuses</option>
                <option value="SCHEDULED">SCHEDULED</option>
                <option value="RESCHEDULED">RESCHEDULED</option>
                <option value="COMPLETED">COMPLETED</option>
                <option value="CANCELLED">CANCELLED</option>
              </select>
            </div>
            <div class="col-md-3">
              <input
                type="text"
                class="form-control form-control-sm"
                placeholder="Search appt #, patient..."
                [ngModel]="searchTerm()"
                (ngModelChange)="searchTerm.set($event); loadAppointments()"
              />
            </div>
          </div>

          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Appt #</th>
                  <th>Date &amp; Slot</th>
                  <th>Patient</th>
                  <th>Doctor / Dept</th>
                  <th>Status</th>
                  <th class="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                @if (appointments().length === 0 && !loading()) {
                  <tr>
                    <td colspan="6" class="text-center text-muted py-4">No appointments found for the selected criteria.</td>
                  </tr>
                }
                @for (appt of appointments(); track appt.appointmentId) {
                  <tr>
                    <td>
                      <a [routerLink]="['/appointments', appt.appointmentId]" class="fw-semibold text-decoration-none">
                        {{ appt.appointmentNumber }}
                      </a>
                      <div class="small text-muted text-truncate" style="max-width: 160px;">{{ appt.reasonForVisit }}</div>
                    </td>
                    <td class="small text-nowrap">
                      <div class="fw-medium">{{ appt.appointmentDate }}</div>
                      <div class="text-muted">{{ appt.startTime.slice(0, 5) }} - {{ appt.endTime.slice(0, 5) }}</div>
                    </td>
                    <td class="small">
                      <div class="fw-medium">{{ appt.patientName }}</div>
                      <div class="text-muted">{{ appt.patientCode }}</div>
                    </td>
                    <td class="small">
                      <div class="fw-medium">{{ appt.doctorName }}</div>
                      <div class="text-muted">{{ appt.departmentName }}</div>
                    </td>
                    <td><app-status-badge [status]="appt.status" /></td>
                    <td class="text-end text-nowrap">
                      <a [routerLink]="['/appointments', appt.appointmentId]" class="btn btn-sm btn-outline-info me-1" title="Details">
                        <i class="bi bi-eye"></i>
                      </a>
                      @if (appt.status === 'SCHEDULED' || appt.status === 'RESCHEDULED') {
                        <button class="btn btn-sm btn-outline-warning me-1" title="Reschedule" (click)="openReschedule(appt)">
                          <i class="bi bi-arrow-repeat"></i>
                        </button>
                        <button class="btn btn-sm btn-outline-success me-1" title="Mark Completed" (click)="completeAppointment(appt)">
                          <i class="bi bi-check2-all"></i>
                        </button>
                        <button class="btn btn-sm btn-outline-danger" title="Cancel Appointment" (click)="cancelTarget.set(appt)">
                          <i class="bi bi-x-circle"></i>
                        </button>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Book Appointment Form -->
      <div class="col-lg-4">
        <div class="clinic-card p-3">
          <h3 class="h6 fw-bold mb-3">
            <i class="bi bi-calendar-plus me-2 text-primary"></i>Book New Appointment
          </h3>

          <form [formGroup]="bookForm" (ngSubmit)="onBookSubmit()">
            <div class="mb-2">
              <label class="form-label" for="apptPatient">Patient <span class="required-star">*</span></label>
              <select id="apptPatient" class="form-select" formControlName="patientId">
                <option [ngValue]="0" disabled>Select registered patient...</option>
                @for (pat of activePatients(); track pat.patientId) {
                  <option [ngValue]="pat.patientId">{{ pat.fullName }} ({{ pat.patientCode }})</option>
                }
              </select>
              @if (hasError('patientId')) {
                <div class="text-danger small mt-1">Please select an active patient.</div>
              }
            </div>

            <div class="mb-2">
              <label class="form-label" for="apptDoctor">Doctor <span class="required-star">*</span></label>
              <select id="apptDoctor" class="form-select" formControlName="doctorId">
                <option [ngValue]="0" disabled>Select active doctor...</option>
                @for (doc of activeDoctors(); track doc.doctorId) {
                  <option [ngValue]="doc.doctorId">{{ doc.fullName }} - {{ doc.departmentName }}</option>
                }
              </select>
              @if (hasError('doctorId')) {
                <div class="text-danger small mt-1">Please select an active doctor.</div>
              }
            </div>

            <div class="mb-2">
              <label class="form-label" for="apptSlot">Available Slot <span class="required-star">*</span></label>
              <select id="apptSlot" class="form-select" formControlName="slotId">
                <option [ngValue]="0" disabled>
                  {{ availableBookSlots().length ? 'Select an available slot...' : 'Select a doctor with open slots' }}
                </option>
                @for (slot of availableBookSlots(); track slot.slotId) {
                  <option [ngValue]="slot.slotId">
                    {{ slot.slotDate }} | {{ slot.startTime.slice(0, 5) }} - {{ slot.endTime.slice(0, 5) }}
                  </option>
                }
              </select>
              @if (hasError('slotId')) {
                <div class="text-danger small mt-1">Please select an available slot.</div>
              }
            </div>

            <div class="mb-3">
              <label class="form-label" for="apptReason">Administrative Reason for Visit <span class="required-star">*</span></label>
              <textarea
                id="apptReason"
                rows="2"
                class="form-control"
                formControlName="reasonForVisit"
                placeholder="e.g., Routine outpatient check-in (non-clinical)"
              ></textarea>
              @if (hasError('reasonForVisit')) {
                <div class="text-danger small mt-1">Reason for visit is required (3-255 characters).</div>
              }
            </div>

            <button type="submit" class="btn btn-clinic-primary w-100" [disabled]="saving()">
              @if (saving()) { <span class="spinner-border spinner-border-sm me-1"></span> }
              Confirm Appointment Booking
            </button>
          </form>
        </div>
      </div>
    </div>

    <!-- Reschedule Modal -->
    @if (rescheduleTarget(); as target) {
      <div class="modal d-block" tabindex="-1" style="background-color: rgba(15, 23, 42, 0.55);" role="dialog" aria-modal="true">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content border-0 shadow-lg">
            <div class="modal-header">
              <h5 class="modal-title fw-semibold">
                <i class="bi bi-arrow-repeat text-warning me-2"></i>
                Reschedule {{ target.appointmentNumber }}
              </h5>
              <button type="button" class="btn-close" aria-label="Close" (click)="rescheduleTarget.set(null)"></button>
            </div>
            <form [formGroup]="rescheduleForm" (ngSubmit)="confirmReschedule()">
              <div class="modal-body">
                <div class="alert alert-light border small mb-3">
                  <strong>Patient:</strong> {{ target.patientName }}<br />
                  <strong>Current Slot:</strong> {{ target.appointmentDate }} ({{ target.startTime.slice(0, 5) }} - {{ target.endTime.slice(0, 5) }}) with {{ target.doctorName }}
                </div>

                <div class="mb-2">
                  <label class="form-label" for="reschDoc">Doctor</label>
                  <select id="reschDoc" class="form-select" formControlName="doctorId" (change)="loadRescheduleSlots()">
                    @for (doc of activeDoctors(); track doc.doctorId) {
                      <option [ngValue]="doc.doctorId">{{ doc.fullName }} ({{ doc.departmentName }})</option>
                    }
                  </select>
                </div>

                <div class="mb-2">
                  <label class="form-label" for="reschSlot">New Available Slot <span class="required-star">*</span></label>
                  <select id="reschSlot" class="form-select" formControlName="slotId">
                    <option [ngValue]="0" disabled>Select new open slot...</option>
                    @for (s of availableRescheduleSlots(); track s.slotId) {
                      <option [ngValue]="s.slotId">{{ s.slotDate }} | {{ s.startTime.slice(0, 5) }} - {{ s.endTime.slice(0, 5) }}</option>
                    }
                  </select>
                  @if (availableRescheduleSlots().length === 0) {
                    <div class="text-warning small mt-1">No available slots found for this doctor. Create one in Doctor Slots first.</div>
                  }
                </div>

                <div class="mb-0">
                  <label class="form-label" for="reschReason">Updated Reason for Visit</label>
                  <input id="reschReason" type="text" class="form-control" formControlName="reasonForVisit" />
                </div>
              </div>
              <div class="modal-footer bg-light">
                <button type="button" class="btn btn-outline-secondary" (click)="rescheduleTarget.set(null)">Close</button>
                <button type="submit" class="btn btn-warning" [disabled]="saving() || rescheduleForm.invalid">
                  @if (saving()) { <span class="spinner-border spinner-border-sm me-1"></span> }
                  Reschedule &amp; Release Old Slot
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    }

    <app-confirm-dialog
      [open]="!!cancelTarget()"
      title="Cancel Appointment"
      [message]="'Cancel appointment ' + (cancelTarget()?.appointmentNumber || '') + ' for ' + (cancelTarget()?.patientName || '') + '? Its reserved slot will be released back to AVAILABLE.'"
      confirmText="Cancel Appointment"
      [busy]="saving()"
      (confirmed)="confirmCancel()"
      (cancelled)="cancelTarget.set(null)"
    />
  `
})
export class AppointmentsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly appointmentService = inject(AppointmentService);
  private readonly slotService = inject(AvailabilitySlotService);
  private readonly doctorService = inject(DoctorService);
  private readonly patientService = inject(PatientService);

  readonly appointments = signal<Appointment[]>([]);
  readonly doctors = signal<Doctor[]>([]);
  readonly activeDoctors = signal<Doctor[]>([]);
  readonly activePatients = signal<Patient[]>([]);
  readonly availableBookSlots = signal<AvailabilitySlot[]>([]);
  readonly availableRescheduleSlots = signal<AvailabilitySlot[]>([]);

  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');

  readonly dateFilter = signal('');
  readonly doctorFilter = signal<number | null>(null);
  readonly statusFilter = signal<AppointmentStatus | ''>('');
  readonly searchTerm = signal('');

  readonly cancelTarget = signal<Appointment | null>(null);
  readonly rescheduleTarget = signal<Appointment | null>(null);

  readonly bookForm = this.fb.nonNullable.group({
    patientId: [0, [Validators.required, Validators.min(1)]],
    doctorId: [0, [Validators.required, Validators.min(1)]],
    slotId: [0, [Validators.required, Validators.min(1)]],
    reasonForVisit: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(255)]]
  });

  readonly rescheduleForm = this.fb.nonNullable.group({
    doctorId: [0, [Validators.required, Validators.min(1)]],
    slotId: [0, [Validators.required, Validators.min(1)]],
    reasonForVisit: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(255)]]
  });

  ngOnInit(): void {
    this.bookForm.controls.doctorId.valueChanges.subscribe((doctorId) => {
      this.onBookDoctorChange(doctorId);
    });
    this.loadLookups();
    this.loadAppointments();
  }

  loadLookups(): void {
    this.doctorService.getAll().subscribe({
      next: (docs) => {
        this.doctors.set(docs);
        this.activeDoctors.set(docs.filter((d) => d.active));
      },
      error: (err: Error) => this.errorMessage.set(err.message)
    });
    this.patientService.getAll('', true).subscribe({
      next: (pats) => this.activePatients.set(pats),
      error: (err: Error) => this.errorMessage.set(err.message)
    });
  }

  loadAppointments(): void {
    this.loading.set(true);
    this.appointmentService
      .getAll({
        appointmentDate: this.dateFilter(),
        doctorId: this.doctorFilter(),
        status: this.statusFilter(),
        search: this.searchTerm()
      })
      .subscribe({
        next: (list) => {
          this.appointments.set(list);
          this.loading.set(false);
        },
        error: (err: Error) => {
          this.errorMessage.set(err.message);
          this.loading.set(false);
        }
      });
  }

  clearFilters(): void {
    this.dateFilter.set('');
    this.doctorFilter.set(null);
    this.statusFilter.set('');
    this.searchTerm.set('');
    this.loadAppointments();
  }

  onBookDoctorChange(doctorId?: number): void {
    const id = doctorId ?? this.bookForm.controls.doctorId.value;
    this.bookForm.controls.slotId.setValue(0, { emitEvent: false });
    if (!id || id <= 0) {
      this.availableBookSlots.set([]);
      return;
    }
    this.slotService.getAll(id, '', 'AVAILABLE').subscribe({
      next: (slots) => this.availableBookSlots.set(slots),
      error: (err: Error) => this.errorMessage.set(err.message)
    });
  }

  hasError(field: keyof typeof this.bookForm.controls): boolean {
    const ctrl = this.bookForm.controls[field];
    return ctrl.invalid && (ctrl.dirty || ctrl.touched);
  }

  onBookSubmit(): void {
    if (this.bookForm.invalid) {
      this.bookForm.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    const payload: AppointmentRequest = this.bookForm.getRawValue();
    this.appointmentService.create(payload).subscribe({
      next: (created) => {
        this.saving.set(false);
        this.successMessage.set(`Appointment ${created.appointmentNumber} booked for ${created.patientName}.`);
        this.bookForm.reset({ patientId: 0, doctorId: 0, slotId: 0, reasonForVisit: '' });
        this.availableBookSlots.set([]);
        this.loadAppointments();
      },
      error: (err: Error) => {
        this.saving.set(false);
        this.errorMessage.set(err.message);
      }
    });
  }

  openReschedule(appt: Appointment): void {
    this.rescheduleTarget.set(appt);
    this.rescheduleForm.reset({
      doctorId: appt.doctorId,
      slotId: 0,
      reasonForVisit: appt.reasonForVisit
    });
    this.loadRescheduleSlots();
  }

  loadRescheduleSlots(): void {
    const doctorId = this.rescheduleForm.controls.doctorId.value;
    this.rescheduleForm.controls.slotId.setValue(0);
    this.slotService.getAll(doctorId, '', 'AVAILABLE').subscribe({
      next: (slots) => this.availableRescheduleSlots.set(slots),
      error: (err: Error) => this.errorMessage.set(err.message)
    });
  }

  confirmReschedule(): void {
    const target = this.rescheduleTarget();
    if (!target || this.rescheduleForm.invalid) {
      this.rescheduleForm.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.errorMessage.set('');
    const { doctorId, slotId, reasonForVisit } = this.rescheduleForm.getRawValue();
    this.appointmentService.reschedule(target.appointmentId, slotId, doctorId, reasonForVisit).subscribe({
      next: (updated) => {
        this.saving.set(false);
        this.rescheduleTarget.set(null);
        this.successMessage.set(`Appointment ${updated.appointmentNumber} rescheduled to ${updated.appointmentDate} ${updated.startTime.slice(0, 5)}.`);
        this.loadAppointments();
      },
      error: (err: Error) => {
        this.saving.set(false);
        this.errorMessage.set(err.message);
      }
    });
  }

  completeAppointment(appt: Appointment): void {
    this.saving.set(true);
    this.errorMessage.set('');
    this.appointmentService.complete(appt.appointmentId).subscribe({
      next: () => {
        this.saving.set(false);
        this.successMessage.set(`Appointment ${appt.appointmentNumber} marked COMPLETED.`);
        this.loadAppointments();
      },
      error: (err: Error) => {
        this.saving.set(false);
        this.errorMessage.set(err.message);
      }
    });
  }

  confirmCancel(): void {
    const target = this.cancelTarget();
    if (!target) return;

    this.saving.set(true);
    this.errorMessage.set('');
    this.appointmentService.cancel(target.appointmentId).subscribe({
      next: () => {
        this.saving.set(false);
        this.cancelTarget.set(null);
        this.successMessage.set(`Appointment ${target.appointmentNumber} cancelled and slot released.`);
        this.loadAppointments();
      },
      error: (err: Error) => {
        this.saving.set(false);
        this.cancelTarget.set(null);
        this.errorMessage.set(err.message);
      }
    });
  }
}

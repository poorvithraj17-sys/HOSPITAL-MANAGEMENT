import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl, FormBuilder, FormsModule, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Appointment, Patient, PatientRequest } from '../../core/models/clinic.models';
import { PatientService } from '../../core/services/patient.service';
import { AppointmentService } from '../../core/services/appointment.service';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';

function pastDateValidator(control: AbstractControl): ValidationErrors | null {
  if (!control.value) return null;
  const todayStr = new Date().toISOString().slice(0, 10);
  return control.value < todayStr ? null : { notPastDate: true };
}

@Component({
  selector: 'app-patients',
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
      title="Patient Registration & Search"
      subtitle="Register new outpatients, maintain contact details, and review appointment history."
      icon="bi-people"
    >
      <button class="btn btn-clinic-primary btn-sm" (click)="startCreate()">
        <i class="bi bi-person-plus me-1"></i> Register Patient
      </button>
    </app-page-header>

    <app-alert-banner
      [loading]="loading()"
      loadingText="Loading patients..."
      [errorMessage]="errorMessage()"
      [successMessage]="successMessage()"
      (clearError)="errorMessage.set('')"
      (clearSuccess)="successMessage.set('')"
    />

    <div class="row g-4">
      <div class="col-lg-8">
        <div class="clinic-card p-3">
          <div class="row g-2 mb-3">
            <div class="col-md-8">
              <div class="input-group input-group-sm">
                <span class="input-group-text"><i class="bi bi-search"></i></span>
                <input
                  type="text"
                  class="form-control"
                  placeholder="Search by patient name, code, phone, or email..."
                  [ngModel]="searchTerm()"
                  (ngModelChange)="searchTerm.set($event); loadPatients()"
                />
              </div>
            </div>
            <div class="col-md-4">
              <select
                class="form-select form-select-sm"
                [ngModel]="activeFilter()"
                (ngModelChange)="activeFilter.set($event); loadPatients()"
              >
                <option value="all">All Statuses</option>
                <option value="true">Active Only</option>
                <option value="false">Inactive Only</option>
              </select>
            </div>
          </div>

          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Patient Name</th>
                  <th>DOB / Gender</th>
                  <th>Contact</th>
                  <th>Visits</th>
                  <th>Status</th>
                  <th class="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                @if (patients().length === 0 && !loading()) {
                  <tr>
                    <td colspan="7" class="text-center text-muted py-4">No matching patient records found.</td>
                  </tr>
                }
                @for (pat of patients(); track pat.patientId) {
                  <tr>
                    <td class="fw-semibold">{{ pat.patientCode }}</td>
                    <td>
                      <div class="fw-medium">{{ pat.fullName }}</div>
                      <div class="small text-muted text-truncate" style="max-width: 190px;">{{ pat.address }}</div>
                    </td>
                    <td class="small">
                      <div>{{ pat.dateOfBirth }}</div>
                      <div class="text-muted">{{ pat.gender }}</div>
                    </td>
                    <td class="small">
                      <div>{{ pat.phone }}</div>
                      <div class="text-muted">{{ pat.email || '—' }}</div>
                    </td>
                    <td>
                      <span class="badge text-bg-light border">{{ pat.appointmentCount }}</span>
                    </td>
                    <td><app-status-badge [status]="pat.active" /></td>
                    <td class="text-end text-nowrap">
                      <button class="btn btn-sm btn-outline-info me-1" title="Details & History" (click)="viewDetails(pat)">
                        <i class="bi bi-eye"></i>
                      </button>
                      <button class="btn btn-sm btn-outline-primary me-1" title="Edit" (click)="startEdit(pat)">
                        <i class="bi bi-pencil"></i>
                      </button>
                      <button class="btn btn-sm btn-outline-danger" title="Delete / Deactivate" (click)="deleteTarget.set(pat)">
                        <i class="bi bi-trash"></i>
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>

        @if (selectedDetail(); as p) {
          <div class="clinic-card p-3 mt-3 border-info">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <h4 class="h6 fw-bold mb-0">Patient Profile &amp; Appointment History: {{ p.fullName }} ({{ p.patientCode }})</h4>
              <button class="btn btn-sm btn-outline-secondary" (click)="selectedDetail.set(null)">Close</button>
            </div>
            <div class="row small g-2 mb-3">
              <div class="col-sm-4"><strong>DOB:</strong> {{ p.dateOfBirth }}</div>
              <div class="col-sm-4"><strong>Gender:</strong> {{ p.gender }}</div>
              <div class="col-sm-4"><strong>Phone:</strong> {{ p.phone }}</div>
              <div class="col-sm-6"><strong>Email:</strong> {{ p.email || 'Not provided' }}</div>
              <div class="col-sm-6"><strong>Address:</strong> {{ p.address }}</div>
            </div>

            <h5 class="small fw-bold text-uppercase text-muted mb-2">Appointment History</h5>
            @if (patientAppointments().length === 0) {
              <p class="small text-muted mb-0">No appointments recorded for this patient yet.</p>
            } @else {
              <div class="table-responsive">
                <table class="table table-sm align-middle mb-0">
                  <thead>
                    <tr>
                      <th>Appt #</th>
                      <th>Date &amp; Time</th>
                      <th>Doctor</th>
                      <th>Reason</th>
                      <th>Status</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (a of patientAppointments(); track a.appointmentId) {
                      <tr>
                        <td class="fw-medium">{{ a.appointmentNumber }}</td>
                        <td class="small">{{ a.appointmentDate }} {{ a.startTime.slice(0, 5) }}</td>
                        <td class="small">{{ a.doctorName }}</td>
                        <td class="small">{{ a.reasonForVisit }}</td>
                        <td><app-status-badge [status]="a.status" /></td>
                        <td class="text-end">
                          <a [routerLink]="['/appointments', a.appointmentId]" class="btn btn-xs btn-outline-secondary btn-sm py-0 px-2">Open</a>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </div>
        }
      </div>

      <!-- Registration / Edit Form -->
      <div class="col-lg-4">
        <div class="clinic-card p-3">
          <h3 class="h6 fw-bold mb-3">{{ editingId() ? 'Edit Patient Profile' : 'Register New Patient' }}</h3>
          <form [formGroup]="form" (ngSubmit)="onSubmit()">
            <div class="mb-2">
              <label class="form-label" for="patCode">Patient Code <span class="required-star">*</span></label>
              <input id="patCode" type="text" class="form-control" formControlName="patientCode" placeholder="e.g., PAT-1005" />
              @if (hasError('patientCode')) {
                <div class="text-danger small mt-1">Valid code (2-20 alphanumeric/hyphen/underscore) is required.</div>
              }
            </div>

            <div class="mb-2">
              <label class="form-label" for="patName">Full Name <span class="required-star">*</span></label>
              <input id="patName" type="text" class="form-control" formControlName="fullName" placeholder="e.g., Ramesh Gupta" />
              @if (hasError('fullName')) {
                <div class="text-danger small mt-1">Full name is required (2-120 characters).</div>
              }
            </div>

            <div class="row g-2 mb-2">
              <div class="col-6">
                <label class="form-label" for="patDob">Date of Birth <span class="required-star">*</span></label>
                <input id="patDob" type="date" class="form-control" formControlName="dateOfBirth" />
                @if (hasError('dateOfBirth')) {
                  <div class="text-danger small mt-1">Must be a valid past date.</div>
                }
              </div>
              <div class="col-6">
                <label class="form-label" for="patGender">Gender <span class="required-star">*</span></label>
                <select id="patGender" class="form-select" formControlName="gender">
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            <div class="mb-2">
              <label class="form-label" for="patPhone">Phone <span class="required-star">*</span></label>
              <input id="patPhone" type="text" class="form-control" formControlName="phone" placeholder="+91-9900112299" />
              @if (hasError('phone')) {
                <div class="text-danger small mt-1">Valid phone number (7-20 chars) is required.</div>
              }
            </div>

            <div class="mb-2">
              <label class="form-label" for="patEmail">Email (Optional)</label>
              <input id="patEmail" type="email" class="form-control" formControlName="email" placeholder="patient@example.com" />
              @if (hasError('email')) {
                <div class="text-danger small mt-1">Enter a valid email address.</div>
              }
            </div>

            <div class="mb-3">
              <label class="form-label" for="patAddress">Address <span class="required-star">*</span></label>
              <textarea id="patAddress" rows="2" class="form-control" formControlName="address" placeholder="Street, Area, City"></textarea>
              @if (hasError('address')) {
                <div class="text-danger small mt-1">Address is required (4-255 characters).</div>
              }
            </div>

            <div class="form-check form-switch mb-3">
              <input id="patActive" class="form-check-input" type="checkbox" formControlName="active" />
              <label class="form-check-label" for="patActive">Patient Active</label>
            </div>

            <div class="d-flex gap-2">
              <button type="submit" class="btn btn-clinic-primary flex-grow-1" [disabled]="saving()">
                @if (saving()) { <span class="spinner-border spinner-border-sm me-1"></span> }
                {{ editingId() ? 'Update Patient' : 'Register Patient' }}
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
      title="Remove or Deactivate Patient"
      [message]="'Proceed for ' + (deleteTarget()?.fullName || '') + '? Patients with appointment history will be deactivated rather than hard deleted.'"
      confirmText="Proceed"
      [busy]="saving()"
      (confirmed)="confirmDelete()"
      (cancelled)="deleteTarget.set(null)"
    />
  `
})
export class PatientsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly patientService = inject(PatientService);
  private readonly appointmentService = inject(AppointmentService);

  readonly patients = signal<Patient[]>([]);
  readonly patientAppointments = signal<Appointment[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');
  readonly searchTerm = signal('');
  readonly activeFilter = signal<'all' | 'true' | 'false'>('all');
  readonly editingId = signal<number | null>(null);
  readonly selectedDetail = signal<Patient | null>(null);
  readonly deleteTarget = signal<Patient | null>(null);

  readonly form = this.fb.nonNullable.group({
    patientCode: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(20), Validators.pattern(/^[A-Za-z0-9_-]+$/)]],
    fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    dateOfBirth: ['', [Validators.required, pastDateValidator]],
    gender: ['Male' as 'Male' | 'Female' | 'Other', [Validators.required]],
    phone: ['', [Validators.required, Validators.pattern(/^[0-9+() -]{7,20}$/)]],
    email: ['', [Validators.email, Validators.maxLength(120)]],
    address: ['', [Validators.required, Validators.minLength(4), Validators.maxLength(255)]],
    active: [true]
  });

  ngOnInit(): void {
    this.loadPatients();
  }

  loadPatients(): void {
    this.loading.set(true);
    const activeParam = this.activeFilter() === 'all' ? null : this.activeFilter() === 'true';
    this.patientService.getAll(this.searchTerm(), activeParam).subscribe({
      next: (list) => {
        this.patients.set(list);
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.errorMessage.set(err.message);
        this.loading.set(false);
      }
    });
  }

  viewDetails(pat: Patient): void {
    this.selectedDetail.set(pat);
    this.appointmentService.getAll({ patientId: pat.patientId }).subscribe({
      next: (list) => this.patientAppointments.set(list),
      error: (err: Error) => this.errorMessage.set(err.message)
    });
  }

  startCreate(): void {
    this.editingId.set(null);
    this.form.reset({
      patientCode: '',
      fullName: '',
      dateOfBirth: '',
      gender: 'Male',
      phone: '',
      email: '',
      address: '',
      active: true
    });
  }

  startEdit(pat: Patient): void {
    this.editingId.set(pat.patientId);
    this.form.patchValue({
      patientCode: pat.patientCode,
      fullName: pat.fullName,
      dateOfBirth: pat.dateOfBirth,
      gender: pat.gender,
      phone: pat.phone,
      email: pat.email || '',
      address: pat.address,
      active: pat.active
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
    const payload: PatientRequest = {
      ...raw,
      email: raw.email?.trim() ? raw.email.trim() : null
    };
    const id = this.editingId();
    const req$ = id ? this.patientService.update(id, payload) : this.patientService.create(payload);

    req$.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.successMessage.set(`Patient "${saved.fullName}" ${id ? 'updated' : 'registered'} successfully.`);
        this.startCreate();
        this.loadPatients();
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
    this.patientService.delete(target.patientId).subscribe({
      next: (res) => {
        this.saving.set(false);
        this.deleteTarget.set(null);
        this.successMessage.set(res.message);
        this.loadPatients();
      },
      error: (err: Error) => {
        this.saving.set(false);
        this.deleteTarget.set(null);
        this.errorMessage.set(err.message);
      }
    });
  }
}

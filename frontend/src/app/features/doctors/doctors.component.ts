import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Department, Doctor, DoctorRequest } from '../../core/models/clinic.models';
import { DepartmentService } from '../../core/services/department.service';
import { DoctorService } from '../../core/services/doctor.service';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';

@Component({
  selector: 'app-doctors',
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
      title="Doctor Directory"
      subtitle="Maintain outpatient doctors, department assignments, and active availability."
      icon="bi-person-badge"
    >
      <button class="btn btn-clinic-primary btn-sm" (click)="startCreate()">
        <i class="bi bi-plus-lg me-1"></i> Add Doctor
      </button>
    </app-page-header>

    <app-alert-banner
      [loading]="loading()"
      loadingText="Loading doctors..."
      [errorMessage]="errorMessage()"
      [successMessage]="successMessage()"
      (clearError)="errorMessage.set('')"
      (clearSuccess)="successMessage.set('')"
    />

    <div class="row g-4">
      <div class="col-lg-8">
        <div class="clinic-card p-3">
          <div class="row g-2 mb-3">
            <div class="col-md-5">
              <div class="input-group input-group-sm">
                <span class="input-group-text"><i class="bi bi-search"></i></span>
                <input
                  type="text"
                  class="form-control"
                  placeholder="Search name, code, qualification..."
                  [ngModel]="searchTerm()"
                  (ngModelChange)="searchTerm.set($event); loadDoctors()"
                />
              </div>
            </div>
            <div class="col-md-4">
              <select
                class="form-select form-select-sm"
                [ngModel]="departmentFilter()"
                (ngModelChange)="departmentFilter.set($event ? +$event : null); loadDoctors()"
              >
                <option [ngValue]="null">All Departments</option>
                @for (dept of departments(); track dept.departmentId) {
                  <option [ngValue]="dept.departmentId">{{ dept.departmentName }}</option>
                }
              </select>
            </div>
            <div class="col-md-3">
              <select
                class="form-select form-select-sm"
                [ngModel]="activeFilter()"
                (ngModelChange)="activeFilter.set($event); loadDoctors()"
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
                  <th>Doctor</th>
                  <th>Department</th>
                  <th>Contact</th>
                  <th>Status</th>
                  <th class="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                @if (doctors().length === 0 && !loading()) {
                  <tr>
                    <td colspan="6" class="text-center text-muted py-4">No doctors found.</td>
                  </tr>
                }
                @for (doc of doctors(); track doc.doctorId) {
                  <tr>
                    <td class="fw-semibold">{{ doc.doctorCode }}</td>
                    <td>
                      <div class="fw-medium">{{ doc.fullName }}</div>
                      <div class="small text-muted">{{ doc.qualification }}</div>
                    </td>
                    <td>
                      <span class="badge text-bg-light border">{{ doc.departmentName }}</span>
                    </td>
                    <td class="small">
                      <div>{{ doc.phone }}</div>
                      <div class="text-muted">{{ doc.email }}</div>
                    </td>
                    <td><app-status-badge [status]="doc.active" /></td>
                    <td class="text-end text-nowrap">
                      <button class="btn btn-sm btn-outline-info me-1" title="View Details" (click)="selectedDetail.set(doc)">
                        <i class="bi bi-eye"></i>
                      </button>
                      <button class="btn btn-sm btn-outline-primary me-1" title="Edit" (click)="startEdit(doc)">
                        <i class="bi bi-pencil"></i>
                      </button>
                      <button class="btn btn-sm btn-outline-danger" title="Delete / Deactivate" (click)="deleteTarget.set(doc)">
                        <i class="bi bi-trash"></i>
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>

        @if (selectedDetail(); as doc) {
          <div class="clinic-card p-3 mt-3 border-info">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <h4 class="h6 fw-bold mb-0">{{ doc.fullName }} ({{ doc.doctorCode }})</h4>
              <button class="btn btn-sm btn-outline-secondary" (click)="selectedDetail.set(null)">Close</button>
            </div>
            <div class="row small g-2">
              <div class="col-sm-6"><strong>Department:</strong> {{ doc.departmentName }} ({{ doc.departmentCode }})</div>
              <div class="col-sm-6"><strong>Qualification:</strong> {{ doc.qualification }}</div>
              <div class="col-sm-6"><strong>Phone:</strong> {{ doc.phone }}</div>
              <div class="col-sm-6"><strong>Email:</strong> {{ doc.email }}</div>
            </div>
          </div>
        }
      </div>

      <!-- Create / Edit Form -->
      <div class="col-lg-4">
        <div class="clinic-card p-3">
          <h3 class="h6 fw-bold mb-3">{{ editingId() ? 'Edit Doctor' : 'Add New Doctor' }}</h3>
          <form [formGroup]="form" (ngSubmit)="onSubmit()">
            <div class="mb-2">
              <label class="form-label" for="docCode">Doctor Code <span class="required-star">*</span></label>
              <input id="docCode" type="text" class="form-control" formControlName="doctorCode" placeholder="e.g., DOC-105" />
              @if (hasError('doctorCode')) {
                <div class="text-danger small mt-1">Valid code (2-20 alphanumeric/hyphen/underscore) is required.</div>
              }
            </div>

            <div class="mb-2">
              <label class="form-label" for="docName">Full Name <span class="required-star">*</span></label>
              <input id="docName" type="text" class="form-control" formControlName="fullName" placeholder="e.g., Dr. Priya Nair" />
              @if (hasError('fullName')) {
                <div class="text-danger small mt-1">Full name is required (2-120 characters).</div>
              }
            </div>

            <div class="mb-2">
              <label class="form-label" for="docQual">Qualification <span class="required-star">*</span></label>
              <input id="docQual" type="text" class="form-control" formControlName="qualification" placeholder="e.g., MBBS, MD" />
              @if (hasError('qualification')) {
                <div class="text-danger small mt-1">Qualification is required.</div>
              }
            </div>

            <div class="mb-2">
              <label class="form-label" for="docDept">Department <span class="required-star">*</span></label>
              <select id="docDept" class="form-select" formControlName="departmentId">
                <option [ngValue]="0" disabled>Select department...</option>
                @for (dept of departments(); track dept.departmentId) {
                  <option [ngValue]="dept.departmentId" [disabled]="!dept.active">
                    {{ dept.departmentName }} {{ !dept.active ? '(Inactive)' : '' }}
                  </option>
                }
              </select>
              @if (hasError('departmentId')) {
                <div class="text-danger small mt-1">Please select a department.</div>
              }
            </div>

            <div class="mb-2">
              <label class="form-label" for="docPhone">Phone <span class="required-star">*</span></label>
              <input id="docPhone" type="text" class="form-control" formControlName="phone" placeholder="+91-9845012345" />
              @if (hasError('phone')) {
                <div class="text-danger small mt-1">Valid phone number (7-20 chars) is required.</div>
              }
            </div>

            <div class="mb-3">
              <label class="form-label" for="docEmail">Email <span class="required-star">*</span></label>
              <input id="docEmail" type="email" class="form-control" formControlName="email" placeholder="doctor@clinic.local" />
              @if (hasError('email')) {
                <div class="text-danger small mt-1">Valid email address is required.</div>
              }
            </div>

            <div class="form-check form-switch mb-3">
              <input id="docActive" class="form-check-input" type="checkbox" formControlName="active" />
              <label class="form-check-label" for="docActive">Doctor Active</label>
            </div>

            <div class="d-flex gap-2">
              <button type="submit" class="btn btn-clinic-primary flex-grow-1" [disabled]="saving()">
                @if (saving()) { <span class="spinner-border spinner-border-sm me-1"></span> }
                {{ editingId() ? 'Update Doctor' : 'Create Doctor' }}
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
      title="Remove or Deactivate Doctor"
      [message]="'Proceed for ' + (deleteTarget()?.fullName || '') + '? Doctors with appointment history will be automatically deactivated rather than hard deleted.'"
      confirmText="Proceed"
      [busy]="saving()"
      (confirmed)="confirmDelete()"
      (cancelled)="deleteTarget.set(null)"
    />
  `
})
export class DoctorsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly doctorService = inject(DoctorService);
  private readonly departmentService = inject(DepartmentService);

  readonly doctors = signal<Doctor[]>([]);
  readonly departments = signal<Department[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');
  readonly searchTerm = signal('');
  readonly departmentFilter = signal<number | null>(null);
  readonly activeFilter = signal<'all' | 'true' | 'false'>('all');
  readonly editingId = signal<number | null>(null);
  readonly selectedDetail = signal<Doctor | null>(null);
  readonly deleteTarget = signal<Doctor | null>(null);

  readonly form = this.fb.nonNullable.group({
    doctorCode: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(20), Validators.pattern(/^[A-Za-z0-9_-]+$/)]],
    fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    qualification: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    departmentId: [0, [Validators.required, Validators.min(1)]],
    phone: ['', [Validators.required, Validators.pattern(/^[0-9+() -]{7,20}$/)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(120)]],
    active: [true]
  });

  ngOnInit(): void {
    const deptParam = this.route.snapshot.queryParamMap.get('departmentId');
    if (deptParam) {
      this.departmentFilter.set(+deptParam);
    }
    this.departmentService.getAll().subscribe({
      next: (list) => this.departments.set(list),
      error: (err: Error) => this.errorMessage.set(err.message)
    });
    this.loadDoctors();
  }

  loadDoctors(): void {
    this.loading.set(true);
    const activeParam = this.activeFilter() === 'all' ? null : this.activeFilter() === 'true';
    this.doctorService.getAll(this.searchTerm(), this.departmentFilter(), activeParam).subscribe({
      next: (list) => {
        this.doctors.set(list);
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.errorMessage.set(err.message);
        this.loading.set(false);
      }
    });
  }

  startCreate(): void {
    this.editingId.set(null);
    this.form.reset({
      doctorCode: '',
      fullName: '',
      qualification: '',
      departmentId: 0,
      phone: '',
      email: '',
      active: true
    });
  }

  startEdit(doc: Doctor): void {
    this.editingId.set(doc.doctorId);
    this.form.patchValue({
      doctorCode: doc.doctorCode,
      fullName: doc.fullName,
      qualification: doc.qualification,
      departmentId: doc.departmentId,
      phone: doc.phone,
      email: doc.email,
      active: doc.active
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

    const payload: DoctorRequest = this.form.getRawValue();
    const id = this.editingId();
    const req$ = id ? this.doctorService.update(id, payload) : this.doctorService.create(payload);

    req$.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.successMessage.set(`Doctor "${saved.fullName}" ${id ? 'updated' : 'created'} successfully.`);
        this.startCreate();
        this.loadDoctors();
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
    this.doctorService.delete(target.doctorId).subscribe({
      next: (res) => {
        this.saving.set(false);
        this.deleteTarget.set(null);
        this.successMessage.set(res.message);
        this.loadDoctors();
      },
      error: (err: Error) => {
        this.saving.set(false);
        this.deleteTarget.set(null);
        this.errorMessage.set(err.message);
      }
    });
  }
}

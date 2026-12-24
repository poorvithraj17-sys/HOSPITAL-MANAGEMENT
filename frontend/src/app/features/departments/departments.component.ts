import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Department, DepartmentRequest } from '../../core/models/clinic.models';
import { DepartmentService } from '../../core/services/department.service';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';

@Component({
  selector: 'app-departments',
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
      title="Department Directory"
      subtitle="Manage hospital outpatient departments, clinic locations, and active status."
      icon="bi-building"
    >
      <button class="btn btn-clinic-primary btn-sm" (click)="startCreate()">
        <i class="bi bi-plus-lg me-1"></i> Add Department
      </button>
    </app-page-header>

    <app-alert-banner
      [loading]="loading()"
      loadingText="Loading departments..."
      [errorMessage]="errorMessage()"
      [successMessage]="successMessage()"
      (clearError)="errorMessage.set('')"
      (clearSuccess)="successMessage.set('')"
    />

    <div class="row g-4">
      <!-- List + Filters -->
      <div class="col-lg-8">
        <div class="clinic-card p-3">
          <div class="row g-2 mb-3">
            <div class="col-md-7">
              <div class="input-group input-group-sm">
                <span class="input-group-text"><i class="bi bi-search"></i></span>
                <input
                  type="text"
                  class="form-control"
                  placeholder="Search by department name, code, or location..."
                  [ngModel]="searchTerm()"
                  (ngModelChange)="searchTerm.set($event); loadDepartments()"
                />
              </div>
            </div>
            <div class="col-md-5">
              <select
                class="form-select form-select-sm"
                [ngModel]="activeFilter()"
                (ngModelChange)="activeFilter.set($event); loadDepartments()"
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
                  <th>Department Name</th>
                  <th>Location</th>
                  <th>Doctors</th>
                  <th>Status</th>
                  <th class="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                @if (departments().length === 0 && !loading()) {
                  <tr>
                    <td colspan="6" class="text-center text-muted py-4">No departments match your filter.</td>
                  </tr>
                }
                @for (dept of departments(); track dept.departmentId) {
                  <tr>
                    <td class="fw-semibold">{{ dept.departmentCode }}</td>
                    <td>{{ dept.departmentName }}</td>
                    <td class="small text-muted">{{ dept.location }}</td>
                    <td>
                      <a [routerLink]="['/doctors']" [queryParams]="{ departmentId: dept.departmentId }" class="badge text-bg-light border text-decoration-none">
                        {{ dept.doctorCount }} doctor(s)
                      </a>
                    </td>
                    <td><app-status-badge [status]="dept.active" /></td>
                    <td class="text-end text-nowrap">
                      <button class="btn btn-sm btn-outline-info me-1" title="Details" (click)="selectedDetail.set(dept)">
                        <i class="bi bi-eye"></i>
                      </button>
                      <button class="btn btn-sm btn-outline-primary me-1" title="Edit" (click)="startEdit(dept)">
                        <i class="bi bi-pencil"></i>
                      </button>
                      <button class="btn btn-sm btn-outline-danger" title="Delete or Deactivate" (click)="askDelete(dept)">
                        <i class="bi bi-trash"></i>
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>

        @if (selectedDetail(); as d) {
          <div class="clinic-card p-3 mt-3 border-info">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <h4 class="h6 fw-bold mb-0">Department Details: {{ d.departmentName }}</h4>
              <button class="btn btn-sm btn-outline-secondary" (click)="selectedDetail.set(null)">Close</button>
            </div>
            <div class="row small g-2">
              <div class="col-sm-4"><strong>ID:</strong> {{ d.departmentId }}</div>
              <div class="col-sm-4"><strong>Code:</strong> {{ d.departmentCode }}</div>
              <div class="col-sm-4"><strong>Status:</strong> {{ d.active ? 'Active' : 'Inactive' }}</div>
              <div class="col-sm-8"><strong>Location:</strong> {{ d.location }}</div>
              <div class="col-sm-4"><strong>Assigned Doctors:</strong> {{ d.doctorCount }}</div>
            </div>
          </div>
        }
      </div>

      <!-- Create / Edit Form -->
      <div class="col-lg-4">
        <div class="clinic-card p-3">
          <h3 class="h6 fw-bold mb-3">
            {{ editingId() ? 'Edit Department' : 'Add New Department' }}
          </h3>

          <form [formGroup]="form" (ngSubmit)="onSubmit()">
            <div class="mb-3">
              <label class="form-label" for="deptCode">Department Code <span class="required-star">*</span></label>
              <input id="deptCode" type="text" class="form-control" formControlName="departmentCode" placeholder="e.g., GEN-MED" />
              @if (hasError('departmentCode')) {
                <div class="text-danger small mt-1">
                  @if (form.controls.departmentCode.errors?.['required']) { Department code is required. }
                  @else if (form.controls.departmentCode.errors?.['pattern']) { Only letters, digits, hyphens, and underscores allowed. }
                  @else { Must be 2 to 20 characters. }
                </div>
              }
            </div>

            <div class="mb-3">
              <label class="form-label" for="deptName">Department Name <span class="required-star">*</span></label>
              <input id="deptName" type="text" class="form-control" formControlName="departmentName" placeholder="e.g., General Medicine" />
              @if (hasError('departmentName')) {
                <div class="text-danger small mt-1">Department name is required (2-100 characters).</div>
              }
            </div>

            <div class="mb-3">
              <label class="form-label" for="deptLoc">Clinic Location <span class="required-star">*</span></label>
              <input id="deptLoc" type="text" class="form-control" formControlName="location" placeholder="e.g., Block A, Ground Floor" />
              @if (hasError('location')) {
                <div class="text-danger small mt-1">Location is required (2-120 characters).</div>
              }
            </div>

            <div class="form-check form-switch mb-3">
              <input id="deptActive" class="form-check-input" type="checkbox" formControlName="active" />
              <label class="form-check-label" for="deptActive">Department Active</label>
            </div>

            <div class="d-flex gap-2">
              <button type="submit" class="btn btn-clinic-primary flex-grow-1" [disabled]="saving()">
                @if (saving()) { <span class="spinner-border spinner-border-sm me-1"></span> }
                {{ editingId() ? 'Update Department' : 'Create Department' }}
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
      title="Delete Department"
      [message]="'Delete department ' + (deleteTarget()?.departmentName || '') + '? Note: Departments with assigned doctors cannot be deleted and must be deactivated instead.'"
      confirmText="Delete"
      [busy]="saving()"
      (confirmed)="confirmDelete()"
      (cancelled)="deleteTarget.set(null)"
    />
  `
})
export class DepartmentsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly departmentService = inject(DepartmentService);

  readonly departments = signal<Department[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');
  readonly searchTerm = signal('');
  readonly activeFilter = signal<'all' | 'true' | 'false'>('all');
  readonly editingId = signal<number | null>(null);
  readonly selectedDetail = signal<Department | null>(null);
  readonly deleteTarget = signal<Department | null>(null);

  readonly form = this.fb.nonNullable.group({
    departmentCode: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(20), Validators.pattern(/^[A-Za-z0-9_-]+$/)]],
    departmentName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    location: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    active: [true]
  });

  ngOnInit(): void {
    this.loadDepartments();
  }

  loadDepartments(): void {
    this.loading.set(true);
    const activeParam = this.activeFilter() === 'all' ? null : this.activeFilter() === 'true';
    this.departmentService.getAll(this.searchTerm(), activeParam).subscribe({
      next: (list) => {
        this.departments.set(list);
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
    this.form.reset({ departmentCode: '', departmentName: '', location: '', active: true });
  }

  startEdit(dept: Department): void {
    this.editingId.set(dept.departmentId);
    this.form.patchValue({
      departmentCode: dept.departmentCode,
      departmentName: dept.departmentName,
      location: dept.location,
      active: dept.active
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

    const payload: DepartmentRequest = this.form.getRawValue();
    const id = this.editingId();
    const req$ = id ? this.departmentService.update(id, payload) : this.departmentService.create(payload);

    req$.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.successMessage.set(`Department "${saved.departmentName}" ${id ? 'updated' : 'created'} successfully.`);
        this.startCreate();
        this.loadDepartments();
      },
      error: (err: Error) => {
        this.saving.set(false);
        this.errorMessage.set(err.message);
      }
    });
  }

  askDelete(dept: Department): void {
    this.deleteTarget.set(dept);
  }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target) return;

    this.saving.set(true);
    this.errorMessage.set('');
    this.departmentService.delete(target.departmentId).subscribe({
      next: () => {
        this.saving.set(false);
        this.deleteTarget.set(null);
        this.successMessage.set(`Department "${target.departmentName}" deleted.`);
        if (this.selectedDetail()?.departmentId === target.departmentId) {
          this.selectedDetail.set(null);
        }
        this.loadDepartments();
      },
      error: (err: Error) => {
        this.saving.set(false);
        this.deleteTarget.set(null);
        this.errorMessage.set(err.message);
      }
    });
  }
}

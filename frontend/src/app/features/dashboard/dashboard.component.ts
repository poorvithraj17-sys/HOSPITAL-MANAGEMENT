import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DashboardService } from '../../core/services/dashboard.service';
import { DashboardSummary } from '../../core/models/clinic.models';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, PageHeaderComponent, AlertBannerComponent, StatusBadgeComponent],
  template: `
    <app-page-header
      title="Clinic Administration Dashboard"
      subtitle="Daily outpatient overview, slot utilization, and doctor-wise schedule (non-clinical administrative view)."
      icon="bi-speedometer2"
    >
      <div class="d-flex align-items-center gap-2">
        <label class="small text-muted mb-0" for="dashDate">Date:</label>
        <input
          id="dashDate"
          type="date"
          class="form-control form-control-sm"
          [ngModel]="selectedDate()"
          (ngModelChange)="onDateChange($event)"
        />
        <a routerLink="/appointments" [queryParams]="{ action: 'book' }" class="btn btn-clinic-primary btn-sm text-nowrap">
          <i class="bi bi-plus-circle me-1"></i> Book Appointment
        </a>
      </div>
    </app-page-header>

    <app-alert-banner
      [loading]="loading()"
      loadingText="Loading clinic summary..."
      [errorMessage]="errorMessage()"
      (clearError)="errorMessage.set('')"
    />

    @if (summary(); as s) {
      <!-- KPI Cards -->
      <div class="row g-3 mb-4">
        <div class="col-12 col-sm-6 col-xl-3">
          <div class="clinic-card clinic-kpi-card p-3 h-100">
            <div class="d-flex justify-content-between align-items-start">
              <div>
                <div class="text-muted small fw-medium">Appointments on {{ s.date }}</div>
                <div class="fs-2 fw-bold text-dark mt-1">{{ s.todayAppointmentsTotal }}</div>
              </div>
              <span class="badge text-bg-primary bg-opacity-10 text-primary p-2">
                <i class="bi bi-calendar2-check fs-5"></i>
              </span>
            </div>
            <div class="small text-muted mt-2">
              <span class="text-primary fw-medium">{{ s.todayScheduledCount }}</span> scheduled ·
              <span class="text-warning fw-medium">{{ s.todayRescheduledCount }}</span> rescheduled ·
              <span class="text-danger fw-medium">{{ s.todayCancelledCount }}</span> cancelled
            </div>
          </div>
        </div>

        <div class="col-12 col-sm-6 col-xl-3">
          <div class="clinic-card clinic-kpi-card p-3 h-100" style="border-left-color: #1496a0;">
            <div class="d-flex justify-content-between align-items-start">
              <div>
                <div class="text-muted small fw-medium">Slot Utilization</div>
                <div class="fs-2 fw-bold text-dark mt-1">{{ s.todaySlotUtilizationPercent }}%</div>
              </div>
              <span class="badge text-bg-info bg-opacity-10 text-info p-2">
                <i class="bi bi-clock fs-5"></i>
              </span>
            </div>
            <div class="progress mt-2" style="height: 8px;">
              <div
                class="progress-bar bg-info"
                role="progressbar"
                [style.width.%]="s.todaySlotUtilizationPercent"
              ></div>
            </div>
            <div class="small text-muted mt-2">
              {{ s.todayBookedSlots }} booked / {{ s.todayTotalSlots }} total ({{ s.todayAvailableSlots }} open)
            </div>
          </div>
        </div>

        <div class="col-12 col-sm-6 col-xl-3">
          <div class="clinic-card clinic-kpi-card p-3 h-100" style="border-left-color: #198754;">
            <div class="d-flex justify-content-between align-items-start">
              <div>
                <div class="text-muted small fw-medium">Active Doctors</div>
                <div class="fs-2 fw-bold text-dark mt-1">{{ s.activeDoctors }}</div>
              </div>
              <span class="badge text-bg-success bg-opacity-10 text-success p-2">
                <i class="bi bi-person-badge fs-5"></i>
              </span>
            </div>
            <div class="small text-muted mt-2">
              Across {{ s.activeDepartments }} active department(s) ({{ s.totalDoctors }} total doctors)
            </div>
          </div>
        </div>

        <div class="col-12 col-sm-6 col-xl-3">
          <div class="clinic-card clinic-kpi-card p-3 h-100" style="border-left-color: #6366f1;">
            <div class="d-flex justify-content-between align-items-start">
              <div>
                <div class="text-muted small fw-medium">Registered Patients</div>
                <div class="fs-2 fw-bold text-dark mt-1">{{ s.activePatients }}</div>
              </div>
              <span class="badge text-bg-secondary bg-opacity-10 text-dark p-2">
                <i class="bi bi-people fs-5"></i>
              </span>
            </div>
            <div class="small text-muted mt-2">
              {{ s.totalPatients }} total profiles maintained
            </div>
          </div>
        </div>
      </div>

      <!-- Quick Links & Slot Breakdown -->
      <div class="row g-3 mb-4">
        <div class="col-lg-8">
          <div class="clinic-card p-3 h-100">
            <div class="d-flex justify-content-between align-items-center mb-3">
              <h3 class="h6 fw-bold mb-0">
                <i class="bi bi-list-check me-2 text-primary"></i>Daily Doctor-Wise Appointment Schedule ({{ s.date }})
              </h3>
              <a routerLink="/appointments" class="btn btn-outline-primary btn-sm">Manage All</a>
            </div>

            @if (s.todayAppointments.length === 0) {
              <div class="text-center py-4 text-muted">
                <i class="bi bi-calendar-x fs-2 d-block mb-2"></i>
                No appointments scheduled for {{ s.date }}.
              </div>
            } @else {
              <div class="table-responsive">
                <table class="table table-hover align-middle mb-0">
                  <thead>
                    <tr>
                      <th>Appt #</th>
                      <th>Time</th>
                      <th>Doctor</th>
                      <th>Patient</th>
                      <th>Administrative Reason</th>
                      <th>Status</th>
                      <th class="text-end">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (appt of s.todayAppointments; track appt.appointmentId) {
                      <tr>
                        <td class="fw-semibold">{{ appt.appointmentNumber }}</td>
                        <td class="text-nowrap small">{{ appt.startTime.slice(0, 5) }} - {{ appt.endTime.slice(0, 5) }}</td>
                        <td>
                          <div class="fw-medium">{{ appt.doctorName }}</div>
                          <div class="small text-muted">{{ appt.departmentName }}</div>
                        </td>
                        <td>
                          <div class="fw-medium">{{ appt.patientName }}</div>
                          <div class="small text-muted">{{ appt.patientCode }}</div>
                        </td>
                        <td class="small">{{ appt.reasonForVisit }}</td>
                        <td><app-status-badge [status]="appt.status" /></td>
                        <td class="text-end">
                          <a [routerLink]="['/appointments', appt.appointmentId]" class="btn btn-sm btn-outline-secondary">
                            View
                          </a>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </div>
        </div>

        <div class="col-lg-4">
          <div class="clinic-card p-3 h-100">
            <h3 class="h6 fw-bold mb-3">
              <i class="bi bi-grid-3x3-gap me-2 text-primary"></i>Reception Quick Actions
            </h3>
            <div class="d-grid gap-2 mb-4">
              <a routerLink="/patients" class="btn btn-outline-dark text-start">
                <i class="bi bi-person-plus me-2 text-primary"></i> Register / Search Patient
              </a>
              <a routerLink="/slots" class="btn btn-outline-dark text-start">
                <i class="bi bi-calendar-plus me-2 text-info"></i> Manage Doctor Availability Slots
              </a>
              <a routerLink="/appointments" class="btn btn-outline-dark text-start">
                <i class="bi bi-calendar2-week me-2 text-success"></i> Book / Reschedule Appointment
              </a>
              <a routerLink="/doctors" class="btn btn-outline-dark text-start">
                <i class="bi bi-person-vcard me-2 text-secondary"></i> Doctor &amp; Department Directory
              </a>
            </div>

            <h4 class="h6 fw-bold mb-2">Slot Status Summary ({{ s.date }})</h4>
            <ul class="list-group list-group-flush small">
              <li class="list-group-item d-flex justify-content-between px-0">
                <span>Available Slots</span>
                <span class="badge text-bg-success rounded-pill">{{ s.todayAvailableSlots }}</span>
              </li>
              <li class="list-group-item d-flex justify-content-between px-0">
                <span>Booked Slots</span>
                <span class="badge text-bg-primary rounded-pill">{{ s.todayBookedSlots }}</span>
              </li>
              <li class="list-group-item d-flex justify-content-between px-0">
                <span>Blocked Slots</span>
                <span class="badge text-bg-secondary rounded-pill">{{ s.todayBlockedSlots }}</span>
              </li>
              <li class="list-group-item d-flex justify-content-between px-0">
                <span>Completed Visits</span>
                <span class="badge text-bg-info rounded-pill">{{ s.todayCompletedCount }}</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    }
  `
})
export class DashboardComponent implements OnInit {
  private readonly dashboardService = inject(DashboardService);

  readonly loading = signal(false);
  readonly errorMessage = signal('');
  readonly selectedDate = signal(new Date().toISOString().slice(0, 10));
  readonly summary = signal<DashboardSummary | null>(null);

  ngOnInit(): void {
    this.loadSummary();
  }

  onDateChange(date: string): void {
    this.selectedDate.set(date);
    this.loadSummary();
  }

  loadSummary(): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.dashboardService.getSummary(this.selectedDate()).subscribe({
      next: (data) => {
        this.summary.set(data);
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.errorMessage.set(err.message);
        this.loading.set(false);
      }
    });
  }
}

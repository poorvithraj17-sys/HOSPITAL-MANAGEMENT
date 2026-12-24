import { Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  template: `
    <nav class="navbar navbar-expand-lg navbar-dark shadow-sm" style="background: linear-gradient(90deg, #0a4256 0%, #0f5e7a 100%);">
      <div class="container-fluid px-3 px-lg-4">
        <a class="navbar-brand d-flex align-items-center gap-2 fw-semibold" routerLink="/dashboard">
          <i class="bi bi-hospital fs-4"></i>
          <span>MediDesk Admin</span>
        </a>

        <button
          class="navbar-toggler"
          type="button"
          (click)="menuOpen.set(!menuOpen())"
          aria-label="Toggle navigation"
        >
          <span class="navbar-toggler-icon"></span>
        </button>

        <div class="collapse navbar-collapse" [class.show]="menuOpen()">
          <ul class="navbar-nav me-auto mb-2 mb-lg-0 gap-lg-1">
            <li class="nav-item">
              <a class="nav-link" routerLink="/dashboard" routerLinkActive="active fw-semibold" (click)="menuOpen.set(false)">
                <i class="bi bi-speedometer2 me-1"></i> Dashboard
              </a>
            </li>
            <li class="nav-item">
              <a class="nav-link" routerLink="/appointments" routerLinkActive="active fw-semibold" (click)="menuOpen.set(false)">
                <i class="bi bi-calendar2-check me-1"></i> Appointments
              </a>
            </li>
            <li class="nav-item">
              <a class="nav-link" routerLink="/slots" routerLinkActive="active fw-semibold" (click)="menuOpen.set(false)">
                <i class="bi bi-clock-history me-1"></i> Doctor Slots
              </a>
            </li>
            <li class="nav-item">
              <a class="nav-link" routerLink="/patients" routerLinkActive="active fw-semibold" (click)="menuOpen.set(false)">
                <i class="bi bi-people me-1"></i> Patients
              </a>
            </li>
            <li class="nav-item">
              <a class="nav-link" routerLink="/doctors" routerLinkActive="active fw-semibold" (click)="menuOpen.set(false)">
                <i class="bi bi-person-badge me-1"></i> Doctors
              </a>
            </li>
            <li class="nav-item">
              <a class="nav-link" routerLink="/departments" routerLinkActive="active fw-semibold" (click)="menuOpen.set(false)">
                <i class="bi bi-building me-1"></i> Departments
              </a>
            </li>
          </ul>

          <span class="badge rounded-pill text-bg-light text-dark px-3 py-2">
            <i class="bi bi-shield-check me-1 text-info"></i> Outpatient Admin Desk
          </span>
        </div>
      </div>
    </nav>
  `
})
export class NavbarComponent {
  readonly menuOpen = signal(false);
}

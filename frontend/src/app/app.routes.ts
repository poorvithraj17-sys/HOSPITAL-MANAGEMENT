import { Routes } from '@angular/router';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { DepartmentsComponent } from './features/departments/departments.component';
import { DoctorsComponent } from './features/doctors/doctors.component';
import { PatientsComponent } from './features/patients/patients.component';
import { SlotsComponent } from './features/slots/slots.component';
import { AppointmentsComponent } from './features/appointments/appointments.component';
import { AppointmentDetailComponent } from './features/appointments/appointment-detail.component';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard', component: DashboardComponent, title: 'Dashboard | MediDesk Admin' },
  { path: 'departments', component: DepartmentsComponent, title: 'Departments | MediDesk Admin' },
  { path: 'doctors', component: DoctorsComponent, title: 'Doctors | MediDesk Admin' },
  { path: 'patients', component: PatientsComponent, title: 'Patients | MediDesk Admin' },
  { path: 'slots', component: SlotsComponent, title: 'Doctor Slots | MediDesk Admin' },
  { path: 'appointments', component: AppointmentsComponent, title: 'Appointments | MediDesk Admin' },
  { path: 'appointments/:id', component: AppointmentDetailComponent, title: 'Appointment Detail | MediDesk Admin' },
  { path: '**', redirectTo: 'dashboard' }
];

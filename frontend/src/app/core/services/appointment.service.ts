import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError } from 'rxjs';
import {
  Appointment,
  AppointmentRequest,
  AppointmentStatus,
  AppointmentUpdateRequest
} from '../models/clinic.models';
import { API_BASE_URL, buildHttpParams, handleApiError } from './api-http.util';

@Injectable({ providedIn: 'root' })
export class AppointmentService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${API_BASE_URL}/appointments`;

  getAll(filters?: {
    appointmentDate?: string;
    doctorId?: number | null;
    patientId?: number | null;
    status?: AppointmentStatus | '';
    search?: string;
  }): Observable<Appointment[]> {
    const params = buildHttpParams({
      appointmentDate: filters?.appointmentDate,
      doctorId: filters?.doctorId,
      patientId: filters?.patientId,
      status: filters?.status,
      search: filters?.search
    });
    return this.http.get<Appointment[]>(this.endpoint, { params }).pipe(catchError(handleApiError));
  }

  getById(id: number): Observable<Appointment> {
    return this.http.get<Appointment>(`${this.endpoint}/${id}`).pipe(catchError(handleApiError));
  }

  create(payload: AppointmentRequest): Observable<Appointment> {
    return this.http.post<Appointment>(this.endpoint, payload).pipe(catchError(handleApiError));
  }

  update(id: number, payload: AppointmentUpdateRequest): Observable<Appointment> {
    return this.http.put<Appointment>(`${this.endpoint}/${id}`, payload).pipe(catchError(handleApiError));
  }

  reschedule(id: number, slotId: number, doctorId?: number, reasonForVisit?: string): Observable<Appointment> {
    return this.http
      .patch<Appointment>(`${this.endpoint}/${id}/reschedule`, { slotId, doctorId, reasonForVisit })
      .pipe(catchError(handleApiError));
  }

  cancel(id: number): Observable<Appointment> {
    return this.http.patch<Appointment>(`${this.endpoint}/${id}/cancel`, {}).pipe(catchError(handleApiError));
  }

  complete(id: number): Observable<Appointment> {
    return this.http.patch<Appointment>(`${this.endpoint}/${id}/complete`, {}).pipe(catchError(handleApiError));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.endpoint}/${id}`).pipe(catchError(handleApiError));
  }
}

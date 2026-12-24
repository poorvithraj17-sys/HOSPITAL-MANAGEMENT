import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError } from 'rxjs';
import { AvailabilitySlot, AvailabilitySlotRequest, SlotStatus } from '../models/clinic.models';
import { API_BASE_URL, buildHttpParams, handleApiError } from './api-http.util';

@Injectable({ providedIn: 'root' })
export class AvailabilitySlotService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${API_BASE_URL}/availability-slots`;

  getAll(doctorId?: number | null, slotDate?: string, slotStatus?: SlotStatus | ''): Observable<AvailabilitySlot[]> {
    const params = buildHttpParams({ doctorId, slotDate, slotStatus });
    return this.http.get<AvailabilitySlot[]>(this.endpoint, { params }).pipe(catchError(handleApiError));
  }

  getById(id: number): Observable<AvailabilitySlot> {
    return this.http.get<AvailabilitySlot>(`${this.endpoint}/${id}`).pipe(catchError(handleApiError));
  }

  create(payload: AvailabilitySlotRequest): Observable<AvailabilitySlot> {
    return this.http.post<AvailabilitySlot>(this.endpoint, payload).pipe(catchError(handleApiError));
  }

  update(id: number, payload: AvailabilitySlotRequest): Observable<AvailabilitySlot> {
    return this.http.put<AvailabilitySlot>(`${this.endpoint}/${id}`, payload).pipe(catchError(handleApiError));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.endpoint}/${id}`).pipe(catchError(handleApiError));
  }
}

import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError } from 'rxjs';
import { DeleteActionResponse, Patient, PatientRequest } from '../models/clinic.models';
import { API_BASE_URL, buildHttpParams, handleApiError } from './api-http.util';

@Injectable({ providedIn: 'root' })
export class PatientService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${API_BASE_URL}/patients`;

  getAll(search?: string, active?: boolean | null): Observable<Patient[]> {
    const params = buildHttpParams({ search, active });
    return this.http.get<Patient[]>(this.endpoint, { params }).pipe(catchError(handleApiError));
  }

  getById(id: number): Observable<Patient> {
    return this.http.get<Patient>(`${this.endpoint}/${id}`).pipe(catchError(handleApiError));
  }

  create(payload: PatientRequest): Observable<Patient> {
    return this.http.post<Patient>(this.endpoint, payload).pipe(catchError(handleApiError));
  }

  update(id: number, payload: PatientRequest): Observable<Patient> {
    return this.http.put<Patient>(`${this.endpoint}/${id}`, payload).pipe(catchError(handleApiError));
  }

  deactivate(id: number): Observable<Patient> {
    return this.http.patch<Patient>(`${this.endpoint}/${id}/deactivate`, {}).pipe(catchError(handleApiError));
  }

  delete(id: number): Observable<DeleteActionResponse> {
    return this.http.delete<DeleteActionResponse>(`${this.endpoint}/${id}`).pipe(catchError(handleApiError));
  }
}

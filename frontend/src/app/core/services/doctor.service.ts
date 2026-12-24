import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError } from 'rxjs';
import { DeleteActionResponse, Doctor, DoctorRequest } from '../models/clinic.models';
import { API_BASE_URL, buildHttpParams, handleApiError } from './api-http.util';

@Injectable({ providedIn: 'root' })
export class DoctorService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${API_BASE_URL}/doctors`;

  getAll(search?: string, departmentId?: number | null, active?: boolean | null): Observable<Doctor[]> {
    const params = buildHttpParams({ search, departmentId, active });
    return this.http.get<Doctor[]>(this.endpoint, { params }).pipe(catchError(handleApiError));
  }

  getById(id: number): Observable<Doctor> {
    return this.http.get<Doctor>(`${this.endpoint}/${id}`).pipe(catchError(handleApiError));
  }

  create(payload: DoctorRequest): Observable<Doctor> {
    return this.http.post<Doctor>(this.endpoint, payload).pipe(catchError(handleApiError));
  }

  update(id: number, payload: DoctorRequest): Observable<Doctor> {
    return this.http.put<Doctor>(`${this.endpoint}/${id}`, payload).pipe(catchError(handleApiError));
  }

  deactivate(id: number): Observable<Doctor> {
    return this.http.patch<Doctor>(`${this.endpoint}/${id}/deactivate`, {}).pipe(catchError(handleApiError));
  }

  delete(id: number): Observable<DeleteActionResponse> {
    return this.http.delete<DeleteActionResponse>(`${this.endpoint}/${id}`).pipe(catchError(handleApiError));
  }
}

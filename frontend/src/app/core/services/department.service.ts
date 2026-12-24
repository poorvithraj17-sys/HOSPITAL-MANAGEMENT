import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError } from 'rxjs';
import { Department, DepartmentRequest } from '../models/clinic.models';
import { API_BASE_URL, buildHttpParams, handleApiError } from './api-http.util';

@Injectable({ providedIn: 'root' })
export class DepartmentService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${API_BASE_URL}/departments`;

  getAll(search?: string, active?: boolean | null): Observable<Department[]> {
    const params = buildHttpParams({ search, active });
    return this.http.get<Department[]>(this.endpoint, { params }).pipe(catchError(handleApiError));
  }

  getById(id: number): Observable<Department> {
    return this.http.get<Department>(`${this.endpoint}/${id}`).pipe(catchError(handleApiError));
  }

  create(payload: DepartmentRequest): Observable<Department> {
    return this.http.post<Department>(this.endpoint, payload).pipe(catchError(handleApiError));
  }

  update(id: number, payload: DepartmentRequest): Observable<Department> {
    return this.http.put<Department>(`${this.endpoint}/${id}`, payload).pipe(catchError(handleApiError));
  }

  deactivate(id: number): Observable<Department> {
    return this.http.patch<Department>(`${this.endpoint}/${id}/deactivate`, {}).pipe(catchError(handleApiError));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.endpoint}/${id}`).pipe(catchError(handleApiError));
  }
}

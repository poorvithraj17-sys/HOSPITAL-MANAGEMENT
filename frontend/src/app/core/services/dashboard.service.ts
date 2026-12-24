import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError } from 'rxjs';
import { DashboardSummary } from '../models/clinic.models';
import { API_BASE_URL, buildHttpParams, handleApiError } from './api-http.util';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${API_BASE_URL}/dashboard`;

  getSummary(date?: string): Observable<DashboardSummary> {
    const params = buildHttpParams({ date });
    return this.http.get<DashboardSummary>(this.endpoint, { params }).pipe(catchError(handleApiError));
  }
}

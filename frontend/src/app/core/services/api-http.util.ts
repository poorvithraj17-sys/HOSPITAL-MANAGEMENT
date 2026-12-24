import { HttpErrorResponse, HttpParams } from '@angular/common/http';
import { throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiErrorResponse } from '../models/clinic.models';

export const API_BASE_URL = environment.apiBaseUrl;

export function buildHttpParams(filters: Record<string, string | number | boolean | undefined | null>): HttpParams {
  let params = new HttpParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== null && value !== '') {
      params = params.set(key, String(value));
    }
  }
  return params;
}

export function extractApiError(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return 'Unable to reach the Spring Boot backend at http://localhost:8080. Ensure the backend server is running.';
    }
    const payload = error.error as ApiErrorResponse | undefined;
    if (payload?.fieldErrors) {
      const firstFieldMsgs = Object.entries(payload.fieldErrors)
        .map(([field, msg]) => `${field}: ${msg}`)
        .join(' | ');
      if (firstFieldMsgs) {
        return firstFieldMsgs;
      }
    }
    if (payload?.message) {
      return payload.message;
    }
    return `Request failed (${error.status} ${error.statusText || ''})`.trim();
  }
  return error instanceof Error ? error.message : 'An unexpected error occurred.';
}

export function handleApiError(error: unknown) {
  return throwError(() => new Error(extractApiError(error)));
}

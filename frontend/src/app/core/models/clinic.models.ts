export type SlotStatus = 'AVAILABLE' | 'BOOKED' | 'BLOCKED';
export type AppointmentStatus = 'SCHEDULED' | 'RESCHEDULED' | 'COMPLETED' | 'CANCELLED';

export interface Department {
  departmentId: number;
  departmentName: string;
  departmentCode: string;
  location: string;
  active: boolean;
  doctorCount: number;
}

export interface DepartmentRequest {
  departmentName: string;
  departmentCode: string;
  location: string;
  active: boolean;
}

export interface Doctor {
  doctorId: number;
  doctorCode: string;
  fullName: string;
  qualification: string;
  phone: string;
  email: string;
  departmentId: number;
  departmentName: string;
  departmentCode: string;
  active: boolean;
}

export interface DoctorRequest {
  doctorCode: string;
  fullName: string;
  qualification: string;
  phone: string;
  email: string;
  departmentId: number;
  active: boolean;
}

export interface Patient {
  patientId: number;
  patientCode: string;
  fullName: string;
  dateOfBirth: string;
  gender: 'Male' | 'Female' | 'Other';
  phone: string;
  email: string | null;
  address: string;
  active: boolean;
  appointmentCount: number;
}

export interface PatientRequest {
  patientCode: string;
  fullName: string;
  dateOfBirth: string;
  gender: 'Male' | 'Female' | 'Other';
  phone: string;
  email?: string | null;
  address: string;
  active: boolean;
}

export interface AvailabilitySlot {
  slotId: number;
  doctorId: number;
  doctorCode: string;
  doctorName: string;
  departmentName: string;
  slotDate: string;
  startTime: string;
  endTime: string;
  slotStatus: SlotStatus;
}

export interface AvailabilitySlotRequest {
  doctorId: number;
  slotDate: string;
  startTime: string;
  endTime: string;
  slotStatus: SlotStatus;
}

export interface Appointment {
  appointmentId: number;
  appointmentNumber: string;
  patientId: number;
  patientCode: string;
  patientName: string;
  patientPhone: string;
  doctorId: number;
  doctorCode: string;
  doctorName: string;
  departmentName: string;
  slotId: number;
  appointmentDate: string;
  startTime: string;
  endTime: string;
  reasonForVisit: string;
  status: AppointmentStatus;
}

export interface AppointmentRequest {
  appointmentNumber?: string;
  patientId: number;
  doctorId: number;
  slotId: number;
  reasonForVisit: string;
}

export interface AppointmentUpdateRequest {
  doctorId?: number;
  slotId?: number;
  reasonForVisit?: string;
  status?: AppointmentStatus;
}

export interface DashboardSummary {
  date: string;
  totalDepartments: number;
  activeDepartments: number;
  totalDoctors: number;
  activeDoctors: number;
  totalPatients: number;
  activePatients: number;
  todayAppointmentsTotal: number;
  todayScheduledCount: number;
  todayRescheduledCount: number;
  todayCompletedCount: number;
  todayCancelledCount: number;
  todayTotalSlots: number;
  todayAvailableSlots: number;
  todayBookedSlots: number;
  todayBlockedSlots: number;
  todaySlotUtilizationPercent: number;
  todayAppointments: Appointment[];
}

export interface DeleteActionResponse {
  action: 'DELETED' | 'DEACTIVATED';
  message: string;
  doctor?: Doctor;
  patient?: Patient;
}

export interface ApiErrorResponse {
  timestamp?: string;
  status?: number;
  error?: string;
  message?: string;
  path?: string;
  fieldErrors?: Record<string, string>;
}

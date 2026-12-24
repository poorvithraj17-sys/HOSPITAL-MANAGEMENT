package com.hospital.admin.service;

import com.hospital.admin.dto.AppointmentResponse;
import com.hospital.admin.dto.DashboardSummaryResponse;
import com.hospital.admin.model.AppointmentStatus;
import com.hospital.admin.model.SlotStatus;
import com.hospital.admin.repository.AppointmentRepository;
import com.hospital.admin.repository.AvailabilitySlotRepository;
import com.hospital.admin.repository.DepartmentRepository;
import com.hospital.admin.repository.DoctorRepository;
import com.hospital.admin.repository.PatientRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
public class DashboardService {

    private final DepartmentRepository departmentRepository;
    private final DoctorRepository doctorRepository;
    private final PatientRepository patientRepository;
    private final AvailabilitySlotRepository slotRepository;
    private final AppointmentRepository appointmentRepository;
    private final AppointmentService appointmentService;

    public DashboardService(DepartmentRepository departmentRepository,
                            DoctorRepository doctorRepository,
                            PatientRepository patientRepository,
                            AvailabilitySlotRepository slotRepository,
                            AppointmentRepository appointmentRepository,
                            AppointmentService appointmentService) {
        this.departmentRepository = departmentRepository;
        this.doctorRepository = doctorRepository;
        this.patientRepository = patientRepository;
        this.slotRepository = slotRepository;
        this.appointmentRepository = appointmentRepository;
        this.appointmentService = appointmentService;
    }

    @Transactional(readOnly = true)
    public DashboardSummaryResponse getSummary(LocalDate targetDate) {
        LocalDate date = targetDate != null ? targetDate : LocalDate.now();

        List<AppointmentResponse> dailyAppointments = appointmentRepository.findDailySchedule(date)
                .stream()
                .map(appointmentService::toResponse)
                .toList();

        long totalSlots = slotRepository.countBySlotDate(date);
        long availableSlots = slotRepository.countBySlotDateAndSlotStatus(date, SlotStatus.AVAILABLE);
        long bookedSlots = slotRepository.countBySlotDateAndSlotStatus(date, SlotStatus.BOOKED);
        long blockedSlots = slotRepository.countBySlotDateAndSlotStatus(date, SlotStatus.BLOCKED);
        double utilization = totalSlots > 0 ? Math.round((bookedSlots * 1000.0) / totalSlots) / 10.0 : 0.0;

        DashboardSummaryResponse summary = new DashboardSummaryResponse();
        summary.setDate(date);
        summary.setTotalDepartments(departmentRepository.count());
        summary.setActiveDepartments(departmentRepository.countByActiveTrue());
        summary.setTotalDoctors(doctorRepository.count());
        summary.setActiveDoctors(doctorRepository.countByActiveTrue());
        summary.setTotalPatients(patientRepository.count());
        summary.setActivePatients(patientRepository.countByActiveTrue());

        summary.setTodayAppointmentsTotal(dailyAppointments.size());
        summary.setTodayScheduledCount(dailyAppointments.stream().filter(a -> a.getStatus() == AppointmentStatus.SCHEDULED).count());
        summary.setTodayRescheduledCount(dailyAppointments.stream().filter(a -> a.getStatus() == AppointmentStatus.RESCHEDULED).count());
        summary.setTodayCompletedCount(dailyAppointments.stream().filter(a -> a.getStatus() == AppointmentStatus.COMPLETED).count());
        summary.setTodayCancelledCount(dailyAppointments.stream().filter(a -> a.getStatus() == AppointmentStatus.CANCELLED).count());

        summary.setTodayTotalSlots(totalSlots);
        summary.setTodayAvailableSlots(availableSlots);
        summary.setTodayBookedSlots(bookedSlots);
        summary.setTodayBlockedSlots(blockedSlots);
        summary.setTodaySlotUtilizationPercent(utilization);
        summary.setTodayAppointments(dailyAppointments);

        return summary;
    }
}

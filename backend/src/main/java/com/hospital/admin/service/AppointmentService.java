package com.hospital.admin.service;

import com.hospital.admin.dto.AppointmentRequest;
import com.hospital.admin.dto.AppointmentResponse;
import com.hospital.admin.dto.AppointmentUpdateRequest;
import com.hospital.admin.exception.BusinessRuleException;
import com.hospital.admin.exception.DuplicateResourceException;
import com.hospital.admin.exception.ResourceNotFoundException;
import com.hospital.admin.model.*;
import com.hospital.admin.repository.AppointmentRepository;
import com.hospital.admin.repository.AvailabilitySlotRepository;
import com.hospital.admin.repository.DoctorRepository;
import com.hospital.admin.repository.PatientRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;

@Service
public class AppointmentService {

    private static final List<AppointmentStatus> ACTIVE_STATUSES =
            List.of(AppointmentStatus.SCHEDULED, AppointmentStatus.RESCHEDULED);

    private final AppointmentRepository appointmentRepository;
    private final PatientRepository patientRepository;
    private final DoctorRepository doctorRepository;
    private final AvailabilitySlotRepository slotRepository;

    public AppointmentService(AppointmentRepository appointmentRepository,
                              PatientRepository patientRepository,
                              DoctorRepository doctorRepository,
                              AvailabilitySlotRepository slotRepository) {
        this.appointmentRepository = appointmentRepository;
        this.patientRepository = patientRepository;
        this.doctorRepository = doctorRepository;
        this.slotRepository = slotRepository;
    }

    @Transactional(readOnly = true)
    public List<AppointmentResponse> getAll(LocalDate appointmentDate,
                                            Long doctorId,
                                            Long patientId,
                                            AppointmentStatus status,
                                            String search) {
        String normalizedSearch = (search == null || search.trim().isEmpty()) ? null : search.trim();
        return appointmentRepository.searchAppointments(appointmentDate, doctorId, patientId, status, normalizedSearch)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public AppointmentResponse getById(Long id) {
        return toResponse(findDetailedEntity(id));
    }

    @Transactional
    public AppointmentResponse create(AppointmentRequest request) {
        Patient patient = patientRepository.findById(request.getPatientId())
                .orElseThrow(() -> new ResourceNotFoundException("Patient not found with id: " + request.getPatientId()));
        if (!Boolean.TRUE.equals(patient.getActive())) {
            throw new BusinessRuleException("Cannot book appointment for an inactive patient: " + patient.getFullName());
        }

        AvailabilitySlot slot = slotRepository.findByIdForUpdate(request.getSlotId())
                .orElseThrow(() -> new ResourceNotFoundException("Availability slot not found with id: " + request.getSlotId()));

        Doctor slotDoctor = slot.getDoctor();
        if (!slotDoctor.getDoctorId().equals(request.getDoctorId())) {
            throw new BusinessRuleException("Selected availability slot does not belong to the chosen doctor.");
        }
        if (!Boolean.TRUE.equals(slotDoctor.getActive())) {
            throw new BusinessRuleException("Cannot book appointment with an inactive doctor: " + slotDoctor.getFullName());
        }
        if (!Boolean.TRUE.equals(slotDoctor.getDepartment().getActive())) {
            throw new BusinessRuleException("Cannot book appointment in an inactive department.");
        }

        ensureSlotIsBookable(slot);

        String appointmentNumber = resolveAppointmentNumber(request.getAppointmentNumber(), slot.getSlotDate());

        slot.setSlotStatus(SlotStatus.BOOKED);
        slotRepository.save(slot);

        Appointment appointment = new Appointment();
        appointment.setAppointmentNumber(appointmentNumber);
        appointment.setPatient(patient);
        appointment.setDoctor(slotDoctor);
        appointment.setSlot(slot);
        appointment.setAppointmentDate(slot.getSlotDate());
        appointment.setReasonForVisit(request.getReasonForVisit().trim());
        appointment.setStatus(AppointmentStatus.SCHEDULED);

        return toResponse(appointmentRepository.save(appointment));
    }

    /**
     * Supports updating reason/status or rescheduling to a new slot via PUT /api/appointments/{id}.
     * Rescheduling releases the old slot and reserves the new one atomically.
     */
    @Transactional
    public AppointmentResponse update(Long id, AppointmentUpdateRequest request) {
        Appointment appointment = findDetailedEntity(id);

        if (request.getStatus() == AppointmentStatus.CANCELLED) {
            return cancelInternal(appointment);
        }
        if (request.getStatus() == AppointmentStatus.COMPLETED) {
            return completeInternal(appointment);
        }

        if (!appointment.getStatus().isActiveBooking()) {
            throw new BusinessRuleException(
                    "Only SCHEDULED or RESCHEDULED appointments can be modified or rescheduled. Current status: "
                    + appointment.getStatus());
        }

        if (request.getReasonForVisit() != null && !request.getReasonForVisit().trim().isEmpty()) {
            appointment.setReasonForVisit(request.getReasonForVisit().trim());
        }

        Long currentSlotId = appointment.getSlot().getSlotId();
        if (request.getSlotId() != null && !request.getSlotId().equals(currentSlotId)) {
            rescheduleSlotInternal(appointment, request.getSlotId(), request.getDoctorId());
        } else if (request.getDoctorId() != null
                && !request.getDoctorId().equals(appointment.getDoctor().getDoctorId())) {
            throw new BusinessRuleException("Changing the doctor requires selecting an available slot belonging to that doctor.");
        }

        return toResponse(appointmentRepository.save(appointment));
    }

    @Transactional
    public AppointmentResponse reschedule(Long id, Long newSlotId, Long doctorId, String reasonForVisit) {
        if (newSlotId == null) {
            throw new BusinessRuleException("New slot ID is required to reschedule an appointment.");
        }
        AppointmentUpdateRequest updateRequest = new AppointmentUpdateRequest();
        updateRequest.setSlotId(newSlotId);
        updateRequest.setDoctorId(doctorId);
        updateRequest.setReasonForVisit(reasonForVisit);
        return update(id, updateRequest);
    }

    @Transactional
    public AppointmentResponse cancel(Long id) {
        Appointment appointment = findDetailedEntity(id);
        return cancelInternal(appointment);
    }

    @Transactional
    public AppointmentResponse complete(Long id) {
        Appointment appointment = findDetailedEntity(id);
        return completeInternal(appointment);
    }

    @Transactional
    public void delete(Long id) {
        Appointment appointment = findDetailedEntity(id);
        if (appointment.getStatus().isActiveBooking()) {
            AvailabilitySlot slot = slotRepository.findByIdForUpdate(appointment.getSlot().getSlotId())
                    .orElse(appointment.getSlot());
            if (slot.getSlotStatus() == SlotStatus.BOOKED) {
                slot.setSlotStatus(SlotStatus.AVAILABLE);
                slotRepository.save(slot);
            }
        }
        appointmentRepository.delete(appointment);
    }

    private AppointmentResponse cancelInternal(Appointment appointment) {
        if (appointment.getStatus() == AppointmentStatus.CANCELLED) {
            throw new BusinessRuleException("Appointment is already cancelled.");
        }
        if (appointment.getStatus() == AppointmentStatus.COMPLETED) {
            throw new BusinessRuleException("Completed appointments cannot be cancelled.");
        }

        AvailabilitySlot slot = slotRepository.findByIdForUpdate(appointment.getSlot().getSlotId())
                .orElse(appointment.getSlot());
        if (slot.getSlotStatus() == SlotStatus.BOOKED) {
            slot.setSlotStatus(SlotStatus.AVAILABLE);
            slotRepository.save(slot);
        }

        appointment.setStatus(AppointmentStatus.CANCELLED);
        return toResponse(appointmentRepository.save(appointment));
    }

    private AppointmentResponse completeInternal(Appointment appointment) {
        if (!appointment.getStatus().isActiveBooking()) {
            throw new BusinessRuleException("Only active appointments can be marked as completed.");
        }
        appointment.setStatus(AppointmentStatus.COMPLETED);
        return toResponse(appointmentRepository.save(appointment));
    }

    private void rescheduleSlotInternal(Appointment appointment, Long newSlotId, Long requestedDoctorId) {
        AvailabilitySlot oldSlot = slotRepository.findByIdForUpdate(appointment.getSlot().getSlotId())
                .orElse(appointment.getSlot());
        AvailabilitySlot newSlot = slotRepository.findByIdForUpdate(newSlotId)
                .orElseThrow(() -> new ResourceNotFoundException("Target availability slot not found with id: " + newSlotId));

        Doctor newDoctor = newSlot.getDoctor();
        if (requestedDoctorId != null && !newDoctor.getDoctorId().equals(requestedDoctorId)) {
            throw new BusinessRuleException("Target availability slot does not belong to the specified doctor.");
        }
        if (!Boolean.TRUE.equals(newDoctor.getActive())) {
            throw new BusinessRuleException("Cannot reschedule to an inactive doctor.");
        }

        ensureSlotIsBookable(newSlot);

        // Release old slot and reserve new slot
        if (oldSlot.getSlotStatus() == SlotStatus.BOOKED) {
            oldSlot.setSlotStatus(SlotStatus.AVAILABLE);
            slotRepository.save(oldSlot);
        }
        newSlot.setSlotStatus(SlotStatus.BOOKED);
        slotRepository.save(newSlot);

        appointment.setSlot(newSlot);
        appointment.setDoctor(newDoctor);
        appointment.setAppointmentDate(newSlot.getSlotDate());
        appointment.setStatus(AppointmentStatus.RESCHEDULED);
    }

    private void ensureSlotIsBookable(AvailabilitySlot slot) {
        if (slot.getSlotStatus() != SlotStatus.AVAILABLE) {
            throw new BusinessRuleException(
                    "Availability slot is not available (current status: " + slot.getSlotStatus() + ").");
        }
        if (appointmentRepository.existsBySlotSlotIdAndStatusIn(slot.getSlotId(), ACTIVE_STATUSES)) {
            throw new BusinessRuleException("An active appointment already exists for this doctor and slot.");
        }
    }

    private String resolveAppointmentNumber(String provided, LocalDate slotDate) {
        if (provided != null && !provided.trim().isEmpty()) {
            String normalized = provided.trim().toUpperCase();
            if (appointmentRepository.existsByAppointmentNumberIgnoreCase(normalized)) {
                throw new DuplicateResourceException("Appointment number already exists: " + normalized);
            }
            return normalized;
        }
        String datePart = slotDate.format(DateTimeFormatter.BASIC_ISO_DATE);
        String candidate;
        do {
            String suffix = UUID.randomUUID().toString().substring(0, 4).toUpperCase();
            candidate = "APT-" + datePart + "-" + suffix;
        } while (appointmentRepository.existsByAppointmentNumberIgnoreCase(candidate));
        return candidate;
    }

    private Appointment findDetailedEntity(Long id) {
        return appointmentRepository.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found with id: " + id));
    }

    public AppointmentResponse toResponse(Appointment appointment) {
        Patient patient = appointment.getPatient();
        Doctor doctor = appointment.getDoctor();
        AvailabilitySlot slot = appointment.getSlot();
        return new AppointmentResponse(
                appointment.getAppointmentId(),
                appointment.getAppointmentNumber(),
                patient.getPatientId(),
                patient.getPatientCode(),
                patient.getFullName(),
                patient.getPhone(),
                doctor.getDoctorId(),
                doctor.getDoctorCode(),
                doctor.getFullName(),
                doctor.getDepartment().getDepartmentName(),
                slot.getSlotId(),
                appointment.getAppointmentDate(),
                slot.getStartTime(),
                slot.getEndTime(),
                appointment.getReasonForVisit(),
                appointment.getStatus()
        );
    }
}

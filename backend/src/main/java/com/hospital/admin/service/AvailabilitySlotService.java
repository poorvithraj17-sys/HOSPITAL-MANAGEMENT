package com.hospital.admin.service;

import com.hospital.admin.dto.AvailabilitySlotRequest;
import com.hospital.admin.dto.AvailabilitySlotResponse;
import com.hospital.admin.exception.BusinessRuleException;
import com.hospital.admin.exception.DuplicateResourceException;
import com.hospital.admin.exception.ResourceNotFoundException;
import com.hospital.admin.model.AppointmentStatus;
import com.hospital.admin.model.AvailabilitySlot;
import com.hospital.admin.model.Doctor;
import com.hospital.admin.model.SlotStatus;
import com.hospital.admin.repository.AppointmentRepository;
import com.hospital.admin.repository.AvailabilitySlotRepository;
import com.hospital.admin.repository.DoctorRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
public class AvailabilitySlotService {

    private final AvailabilitySlotRepository slotRepository;
    private final DoctorRepository doctorRepository;
    private final AppointmentRepository appointmentRepository;

    public AvailabilitySlotService(AvailabilitySlotRepository slotRepository,
                                   DoctorRepository doctorRepository,
                                   AppointmentRepository appointmentRepository) {
        this.slotRepository = slotRepository;
        this.doctorRepository = doctorRepository;
        this.appointmentRepository = appointmentRepository;
    }

    @Transactional(readOnly = true)
    public List<AvailabilitySlotResponse> getAll(Long doctorId, LocalDate slotDate, SlotStatus slotStatus) {
        return slotRepository.searchSlots(doctorId, slotDate, slotStatus)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public AvailabilitySlotResponse getById(Long id) {
        return toResponse(findEntityWithDoctor(id));
    }

    @Transactional
    public AvailabilitySlotResponse create(AvailabilitySlotRequest request) {
        validateTimeRange(request);

        Doctor doctor = doctorRepository.findById(request.getDoctorId())
                .map(d -> {
                    d.getDepartment().getDepartmentName();
                    return d;
                })
                .orElseThrow(() -> new ResourceNotFoundException("Doctor not found with id: " + request.getDoctorId()));

        if (!Boolean.TRUE.equals(doctor.getActive())) {
            throw new BusinessRuleException("Cannot create availability slots for an inactive doctor.");
        }

        if (slotRepository.existsOverlappingSlot(
                doctor.getDoctorId(), request.getSlotDate(), request.getStartTime(), request.getEndTime(), null)) {
            throw new DuplicateResourceException(
                    "Overlapping availability slot already exists for Dr. " + doctor.getFullName()
                    + " on " + request.getSlotDate() + ".");
        }

        SlotStatus initialStatus = request.getSlotStatus() != null ? request.getSlotStatus() : SlotStatus.AVAILABLE;
        if (initialStatus == SlotStatus.BOOKED) {
            throw new BusinessRuleException("New availability slots cannot be created directly with status BOOKED.");
        }

        AvailabilitySlot slot = new AvailabilitySlot();
        slot.setDoctor(doctor);
        slot.setSlotDate(request.getSlotDate());
        slot.setStartTime(request.getStartTime());
        slot.setEndTime(request.getEndTime());
        slot.setSlotStatus(initialStatus);

        return toResponse(slotRepository.save(slot));
    }

    @Transactional
    public AvailabilitySlotResponse update(Long id, AvailabilitySlotRequest request) {
        validateTimeRange(request);
        AvailabilitySlot slot = findEntityWithDoctor(id);

        boolean hasActiveBooking = appointmentRepository.existsBySlotSlotIdAndStatusIn(
                id, List.of(AppointmentStatus.SCHEDULED, AppointmentStatus.RESCHEDULED));

        if (hasActiveBooking) {
            throw new BusinessRuleException(
                    "Cannot modify an availability slot that has an active appointment. Reschedule or cancel the appointment first.");
        }

        Doctor doctor = doctorRepository.findById(request.getDoctorId())
                .map(d -> {
                    d.getDepartment().getDepartmentName();
                    return d;
                })
                .orElseThrow(() -> new ResourceNotFoundException("Doctor not found with id: " + request.getDoctorId()));

        if (slotRepository.existsOverlappingSlot(
                doctor.getDoctorId(), request.getSlotDate(), request.getStartTime(), request.getEndTime(), id)) {
            throw new DuplicateResourceException(
                    "Overlapping availability slot already exists for Dr. " + doctor.getFullName()
                    + " on " + request.getSlotDate() + ".");
        }

        if (request.getSlotStatus() == SlotStatus.BOOKED) {
            throw new BusinessRuleException("Slot status cannot be manually set to BOOKED without an appointment.");
        }

        slot.setDoctor(doctor);
        slot.setSlotDate(request.getSlotDate());
        slot.setStartTime(request.getStartTime());
        slot.setEndTime(request.getEndTime());
        if (request.getSlotStatus() != null) {
            slot.setSlotStatus(request.getSlotStatus());
        }

        return toResponse(slotRepository.save(slot));
    }

    @Transactional
    public void delete(Long id) {
        AvailabilitySlot slot = findEntityWithDoctor(id);
        if (slot.getSlotStatus() == SlotStatus.BOOKED || appointmentRepository.existsBySlotSlotId(id)) {
            throw new BusinessRuleException(
                    "Cannot delete a slot linked to appointment history. Change status to BLOCKED if unavailable.");
        }
        slotRepository.delete(slot);
    }

    private void validateTimeRange(AvailabilitySlotRequest request) {
        if (!request.getEndTime().isAfter(request.getStartTime())) {
            throw new BusinessRuleException("Slot end time must be after start time.");
        }
    }

    private AvailabilitySlot findEntityWithDoctor(Long id) {
        return slotRepository.findById(id)
                .map(s -> {
                    s.getDoctor().getDepartment().getDepartmentName();
                    return s;
                })
                .orElseThrow(() -> new ResourceNotFoundException("Availability slot not found with id: " + id));
    }

    public AvailabilitySlotResponse toResponse(AvailabilitySlot slot) {
        Doctor doctor = slot.getDoctor();
        return new AvailabilitySlotResponse(
                slot.getSlotId(),
                doctor.getDoctorId(),
                doctor.getDoctorCode(),
                doctor.getFullName(),
                doctor.getDepartment().getDepartmentName(),
                slot.getSlotDate(),
                slot.getStartTime(),
                slot.getEndTime(),
                slot.getSlotStatus()
        );
    }
}

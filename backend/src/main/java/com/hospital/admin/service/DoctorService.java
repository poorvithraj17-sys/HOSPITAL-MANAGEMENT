package com.hospital.admin.service;

import com.hospital.admin.dto.DoctorRequest;
import com.hospital.admin.dto.DoctorResponse;
import com.hospital.admin.exception.BusinessRuleException;
import com.hospital.admin.exception.DuplicateResourceException;
import com.hospital.admin.exception.ResourceNotFoundException;
import com.hospital.admin.model.Department;
import com.hospital.admin.model.Doctor;
import com.hospital.admin.repository.AppointmentRepository;
import com.hospital.admin.repository.AvailabilitySlotRepository;
import com.hospital.admin.repository.DepartmentRepository;
import com.hospital.admin.repository.DoctorRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class DoctorService {

    private final DoctorRepository doctorRepository;
    private final DepartmentRepository departmentRepository;
    private final AppointmentRepository appointmentRepository;
    private final AvailabilitySlotRepository slotRepository;

    public DoctorService(DoctorRepository doctorRepository,
                         DepartmentRepository departmentRepository,
                         AppointmentRepository appointmentRepository,
                         AvailabilitySlotRepository slotRepository) {
        this.doctorRepository = doctorRepository;
        this.departmentRepository = departmentRepository;
        this.appointmentRepository = appointmentRepository;
        this.slotRepository = slotRepository;
    }

    @Transactional(readOnly = true)
    public List<DoctorResponse> getAll(String search, Long departmentId, Boolean active) {
        String normalizedSearch = (search == null || search.trim().isEmpty()) ? null : search.trim();
        return doctorRepository.searchDoctors(normalizedSearch, departmentId, active)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public DoctorResponse getById(Long id) {
        return toResponse(findEntityWithDepartment(id));
    }

    @Transactional
    public DoctorResponse create(DoctorRequest request) {
        String code = request.getDoctorCode().trim().toUpperCase();
        String email = request.getEmail().trim().toLowerCase();

        if (doctorRepository.existsByDoctorCodeIgnoreCase(code)) {
            throw new DuplicateResourceException("Doctor code already exists: " + code);
        }
        if (doctorRepository.existsByEmailIgnoreCase(email)) {
            throw new DuplicateResourceException("Doctor email already exists: " + email);
        }

        Department department = findActiveOrExistingDepartment(request.getDepartmentId(), true);

        Doctor doctor = new Doctor();
        doctor.setDoctorCode(code);
        doctor.setFullName(request.getFullName().trim());
        doctor.setQualification(request.getQualification().trim());
        doctor.setPhone(request.getPhone().trim());
        doctor.setEmail(email);
        doctor.setDepartment(department);
        doctor.setActive(request.getActive() != null ? request.getActive() : Boolean.TRUE);

        return toResponse(doctorRepository.save(doctor));
    }

    @Transactional
    public DoctorResponse update(Long id, DoctorRequest request) {
        Doctor doctor = findEntityWithDepartment(id);
        String code = request.getDoctorCode().trim().toUpperCase();
        String email = request.getEmail().trim().toLowerCase();

        if (doctorRepository.existsByDoctorCodeIgnoreCaseAndDoctorIdNot(code, id)) {
            throw new DuplicateResourceException("Doctor code already exists: " + code);
        }
        if (doctorRepository.existsByEmailIgnoreCaseAndDoctorIdNot(email, id)) {
            throw new DuplicateResourceException("Doctor email already exists: " + email);
        }

        boolean departmentChanged = !doctor.getDepartment().getDepartmentId().equals(request.getDepartmentId());
        Department department = findActiveOrExistingDepartment(request.getDepartmentId(), departmentChanged);

        doctor.setDoctorCode(code);
        doctor.setFullName(request.getFullName().trim());
        doctor.setQualification(request.getQualification().trim());
        doctor.setPhone(request.getPhone().trim());
        doctor.setEmail(email);
        doctor.setDepartment(department);
        if (request.getActive() != null) {
            doctor.setActive(request.getActive());
        }

        return toResponse(doctorRepository.save(doctor));
    }

    @Transactional
    public DoctorResponse deactivate(Long id) {
        Doctor doctor = findEntityWithDepartment(id);
        doctor.setActive(Boolean.FALSE);
        return toResponse(doctorRepository.save(doctor));
    }

    /**
     * Doctors with appointment history are deactivated rather than hard deleted.
     */
    @Transactional
    public Map<String, Object> deleteOrDeactivate(Long id) {
        Doctor doctor = findEntityWithDepartment(id);
        long appointmentsCount = appointmentRepository.countByDoctorDoctorId(id);
        long slotsCount = slotRepository.countByDoctorDoctorId(id);

        Map<String, Object> result = new LinkedHashMap<>();
        if (appointmentsCount > 0) {
            doctor.setActive(Boolean.FALSE);
            Doctor saved = doctorRepository.save(doctor);
            result.put("action", "DEACTIVATED");
            result.put("message", "Doctor has appointment history (" + appointmentsCount + " record(s)) and was deactivated instead of hard deleted.");
            result.put("doctor", toResponse(saved));
            return result;
        }
        if (slotsCount > 0) {
            throw new BusinessRuleException(
                    "Doctor has " + slotsCount + " availability slot(s). Delete unbooked slots first or deactivate the doctor.");
        }

        doctorRepository.delete(doctor);
        result.put("action", "DELETED");
        result.put("message", "Doctor permanently deleted.");
        return result;
    }

    private Department findActiveOrExistingDepartment(Long departmentId, boolean requireActive) {
        Department department = departmentRepository.findById(departmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Department not found with id: " + departmentId));
        if (requireActive && !Boolean.TRUE.equals(department.getActive())) {
            throw new BusinessRuleException("Cannot assign doctor to an inactive department: " + department.getDepartmentName());
        }
        return department;
    }

    private Doctor findEntityWithDepartment(Long id) {
        return doctorRepository.findById(id)
                .map(d -> {
                    d.getDepartment().getDepartmentName();
                    return d;
                })
                .orElseThrow(() -> new ResourceNotFoundException("Doctor not found with id: " + id));
    }

    public DoctorResponse toResponse(Doctor doctor) {
        Department dept = doctor.getDepartment();
        return new DoctorResponse(
                doctor.getDoctorId(),
                doctor.getDoctorCode(),
                doctor.getFullName(),
                doctor.getQualification(),
                doctor.getPhone(),
                doctor.getEmail(),
                dept.getDepartmentId(),
                dept.getDepartmentName(),
                dept.getDepartmentCode(),
                doctor.getActive()
        );
    }
}

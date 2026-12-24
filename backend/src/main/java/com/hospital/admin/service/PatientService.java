package com.hospital.admin.service;

import com.hospital.admin.dto.PatientRequest;
import com.hospital.admin.dto.PatientResponse;
import com.hospital.admin.exception.DuplicateResourceException;
import com.hospital.admin.exception.ResourceNotFoundException;
import com.hospital.admin.model.Patient;
import com.hospital.admin.repository.AppointmentRepository;
import com.hospital.admin.repository.PatientRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class PatientService {

    private final PatientRepository patientRepository;
    private final AppointmentRepository appointmentRepository;

    public PatientService(PatientRepository patientRepository, AppointmentRepository appointmentRepository) {
        this.patientRepository = patientRepository;
        this.appointmentRepository = appointmentRepository;
    }

    @Transactional(readOnly = true)
    public List<PatientResponse> getAll(String search, Boolean active) {
        String normalizedSearch = (search == null || search.trim().isEmpty()) ? null : search.trim();
        return patientRepository.searchPatients(normalizedSearch, active)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public PatientResponse getById(Long id) {
        return toResponse(findEntity(id));
    }

    @Transactional
    public PatientResponse create(PatientRequest request) {
        String code = request.getPatientCode().trim().toUpperCase();
        String phone = request.getPhone().trim();

        if (patientRepository.existsByPatientCodeIgnoreCase(code)) {
            throw new DuplicateResourceException("Patient code already exists: " + code);
        }
        if (patientRepository.existsByPhone(phone)) {
            throw new DuplicateResourceException("A patient is already registered with phone: " + phone);
        }

        Patient patient = new Patient();
        applyFields(patient, request, code, phone);
        return toResponse(patientRepository.save(patient));
    }

    @Transactional
    public PatientResponse update(Long id, PatientRequest request) {
        Patient patient = findEntity(id);
        String code = request.getPatientCode().trim().toUpperCase();
        String phone = request.getPhone().trim();

        if (patientRepository.existsByPatientCodeIgnoreCaseAndPatientIdNot(code, id)) {
            throw new DuplicateResourceException("Patient code already exists: " + code);
        }
        if (patientRepository.existsByPhoneAndPatientIdNot(phone, id)) {
            throw new DuplicateResourceException("A patient is already registered with phone: " + phone);
        }

        applyFields(patient, request, code, phone);
        return toResponse(patientRepository.save(patient));
    }

    @Transactional
    public PatientResponse deactivate(Long id) {
        Patient patient = findEntity(id);
        patient.setActive(Boolean.FALSE);
        return toResponse(patientRepository.save(patient));
    }

    /**
     * Patients with appointment history are deactivated rather than hard deleted.
     */
    @Transactional
    public Map<String, Object> deleteOrDeactivate(Long id) {
        Patient patient = findEntity(id);
        long appointmentCount = appointmentRepository.countByPatientPatientId(id);

        Map<String, Object> result = new LinkedHashMap<>();
        if (appointmentCount > 0) {
            patient.setActive(Boolean.FALSE);
            Patient saved = patientRepository.save(patient);
            result.put("action", "DEACTIVATED");
            result.put("message", "Patient has appointment history (" + appointmentCount + " record(s)) and was deactivated instead of hard deleted.");
            result.put("patient", toResponse(saved));
            return result;
        }

        patientRepository.delete(patient);
        result.put("action", "DELETED");
        result.put("message", "Patient permanently deleted.");
        return result;
    }

    public Patient findEntity(Long id) {
        return patientRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Patient not found with id: " + id));
    }

    private void applyFields(Patient patient, PatientRequest request, String code, String phone) {
        patient.setPatientCode(code);
        patient.setFullName(request.getFullName().trim());
        patient.setDateOfBirth(request.getDateOfBirth());
        patient.setGender(request.getGender().trim());
        patient.setPhone(phone);
        patient.setEmail(request.getEmail() != null && !request.getEmail().trim().isEmpty()
                ? request.getEmail().trim().toLowerCase() : null);
        patient.setAddress(request.getAddress().trim());
        if (request.getActive() != null) {
            patient.setActive(request.getActive());
        }
    }

    public PatientResponse toResponse(Patient patient) {
        long count = appointmentRepository.countByPatientPatientId(patient.getPatientId());
        return new PatientResponse(
                patient.getPatientId(),
                patient.getPatientCode(),
                patient.getFullName(),
                patient.getDateOfBirth(),
                patient.getGender(),
                patient.getPhone(),
                patient.getEmail(),
                patient.getAddress(),
                patient.getActive(),
                count
        );
    }
}

package com.hospital.admin.service;

import com.hospital.admin.dto.DepartmentRequest;
import com.hospital.admin.dto.DepartmentResponse;
import com.hospital.admin.exception.BusinessRuleException;
import com.hospital.admin.exception.DuplicateResourceException;
import com.hospital.admin.exception.ResourceNotFoundException;
import com.hospital.admin.model.Department;
import com.hospital.admin.repository.DepartmentRepository;
import com.hospital.admin.repository.DoctorRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class DepartmentService {

    private final DepartmentRepository departmentRepository;
    private final DoctorRepository doctorRepository;

    public DepartmentService(DepartmentRepository departmentRepository, DoctorRepository doctorRepository) {
        this.departmentRepository = departmentRepository;
        this.doctorRepository = doctorRepository;
    }

    @Transactional(readOnly = true)
    public List<DepartmentResponse> getAll(String search, Boolean active) {
        String normalizedSearch = normalizeBlankToNull(search);
        return departmentRepository.searchDepartments(normalizedSearch, active)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public DepartmentResponse getById(Long id) {
        Department department = findEntity(id);
        return toResponse(department);
    }

    @Transactional
    public DepartmentResponse create(DepartmentRequest request) {
        String code = request.getDepartmentCode().trim().toUpperCase();
        String name = request.getDepartmentName().trim();

        if (departmentRepository.existsByDepartmentCodeIgnoreCase(code)) {
            throw new DuplicateResourceException("Department code already exists: " + code);
        }
        if (departmentRepository.existsByDepartmentNameIgnoreCase(name)) {
            throw new DuplicateResourceException("Department name already exists: " + name);
        }

        Department department = new Department(
                name,
                code,
                request.getLocation().trim(),
                request.getActive() != null ? request.getActive() : Boolean.TRUE
        );
        return toResponse(departmentRepository.save(department));
    }

    @Transactional
    public DepartmentResponse update(Long id, DepartmentRequest request) {
        Department department = findEntity(id);
        String code = request.getDepartmentCode().trim().toUpperCase();
        String name = request.getDepartmentName().trim();

        if (departmentRepository.existsByDepartmentCodeIgnoreCaseAndDepartmentIdNot(code, id)) {
            throw new DuplicateResourceException("Department code already exists: " + code);
        }
        if (departmentRepository.existsByDepartmentNameIgnoreCaseAndDepartmentIdNot(name, id)) {
            throw new DuplicateResourceException("Department name already exists: " + name);
        }

        department.setDepartmentName(name);
        department.setDepartmentCode(code);
        department.setLocation(request.getLocation().trim());
        if (request.getActive() != null) {
            department.setActive(request.getActive());
        }
        return toResponse(departmentRepository.save(department));
    }

    @Transactional
    public DepartmentResponse deactivate(Long id) {
        Department department = findEntity(id);
        department.setActive(Boolean.FALSE);
        return toResponse(departmentRepository.save(department));
    }

    @Transactional
    public void delete(Long id) {
        Department department = findEntity(id);
        long assignedDoctors = doctorRepository.countByDepartmentDepartmentId(id);
        if (assignedDoctors > 0) {
            throw new BusinessRuleException(
                    "Cannot delete department '" + department.getDepartmentName()
                    + "' because " + assignedDoctors + " doctor(s) are assigned to it. Deactivate it instead.");
        }
        departmentRepository.delete(department);
    }

    public Department findEntity(Long id) {
        return departmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Department not found with id: " + id));
    }

    private DepartmentResponse toResponse(Department department) {
        long doctorCount = doctorRepository.countByDepartmentDepartmentId(department.getDepartmentId());
        return new DepartmentResponse(
                department.getDepartmentId(),
                department.getDepartmentName(),
                department.getDepartmentCode(),
                department.getLocation(),
                department.getActive(),
                doctorCount
        );
    }

    private String normalizeBlankToNull(String value) {
        return (value == null || value.trim().isEmpty()) ? null : value.trim();
    }
}

package com.hospital.admin.repository;

import com.hospital.admin.model.Patient;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface PatientRepository extends JpaRepository<Patient, Long> {

    boolean existsByPatientCodeIgnoreCase(String patientCode);

    boolean existsByPatientCodeIgnoreCaseAndPatientIdNot(String patientCode, Long patientId);

    boolean existsByPhone(String phone);

    boolean existsByPhoneAndPatientIdNot(String phone, Long patientId);

    long countByActiveTrue();

    @Query("""
           SELECT p FROM Patient p
           WHERE (:search IS NULL OR LOWER(p.fullName) LIKE LOWER(CONCAT('%', :search, '%'))
                  OR LOWER(p.patientCode) LIKE LOWER(CONCAT('%', :search, '%'))
                  OR LOWER(p.phone) LIKE LOWER(CONCAT('%', :search, '%'))
                  OR LOWER(COALESCE(p.email, '')) LIKE LOWER(CONCAT('%', :search, '%')))
             AND (:active IS NULL OR p.active = :active)
           ORDER BY p.fullName ASC
           """)
    List<Patient> searchPatients(@Param("search") String search, @Param("active") Boolean active);
}

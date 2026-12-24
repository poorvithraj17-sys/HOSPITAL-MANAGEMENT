package com.hospital.admin.repository;

import com.hospital.admin.model.Doctor;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface DoctorRepository extends JpaRepository<Doctor, Long> {

    boolean existsByDoctorCodeIgnoreCase(String doctorCode);

    boolean existsByDoctorCodeIgnoreCaseAndDoctorIdNot(String doctorCode, Long doctorId);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCaseAndDoctorIdNot(String email, Long doctorId);

    long countByDepartmentDepartmentId(Long departmentId);

    long countByActiveTrue();

    @Query("""
           SELECT doc FROM Doctor doc
           JOIN FETCH doc.department dept
           WHERE (:search IS NULL OR LOWER(doc.fullName) LIKE LOWER(CONCAT('%', :search, '%'))
                  OR LOWER(doc.doctorCode) LIKE LOWER(CONCAT('%', :search, '%'))
                  OR LOWER(doc.qualification) LIKE LOWER(CONCAT('%', :search, '%'))
                  OR LOWER(dept.departmentName) LIKE LOWER(CONCAT('%', :search, '%')))
             AND (:departmentId IS NULL OR dept.departmentId = :departmentId)
             AND (:active IS NULL OR doc.active = :active)
           ORDER BY doc.fullName ASC
           """)
    List<Doctor> searchDoctors(@Param("search") String search,
                               @Param("departmentId") Long departmentId,
                               @Param("active") Boolean active);
}

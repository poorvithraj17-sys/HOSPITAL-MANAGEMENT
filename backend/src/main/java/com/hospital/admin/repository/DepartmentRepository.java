package com.hospital.admin.repository;

import com.hospital.admin.model.Department;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface DepartmentRepository extends JpaRepository<Department, Long> {

    boolean existsByDepartmentCodeIgnoreCase(String departmentCode);

    boolean existsByDepartmentCodeIgnoreCaseAndDepartmentIdNot(String departmentCode, Long departmentId);

    boolean existsByDepartmentNameIgnoreCase(String departmentName);

    boolean existsByDepartmentNameIgnoreCaseAndDepartmentIdNot(String departmentName, Long departmentId);

    long countByActiveTrue();

    @Query("""
           SELECT d FROM Department d
           WHERE (:search IS NULL OR LOWER(d.departmentName) LIKE LOWER(CONCAT('%', :search, '%'))
                  OR LOWER(d.departmentCode) LIKE LOWER(CONCAT('%', :search, '%'))
                  OR LOWER(d.location) LIKE LOWER(CONCAT('%', :search, '%')))
             AND (:active IS NULL OR d.active = :active)
           ORDER BY d.departmentName ASC
           """)
    List<Department> searchDepartments(@Param("search") String search, @Param("active") Boolean active);
}

package com.hospital.admin.model;

import jakarta.persistence.*;

@Entity
@Table(
    name = "departments",
    uniqueConstraints = {
        @UniqueConstraint(name = "uk_departments_code", columnNames = "department_code"),
        @UniqueConstraint(name = "uk_departments_name", columnNames = "department_name")
    }
)
public class Department {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "department_id")
    private Long departmentId;

    @Column(name = "department_name", nullable = false, length = 100)
    private String departmentName;

    @Column(name = "department_code", nullable = false, length = 20)
    private String departmentCode;

    @Column(name = "location", nullable = false, length = 120)
    private String location;

    @Column(name = "active", nullable = false)
    private Boolean active = Boolean.TRUE;

    public Department() {
    }

    public Department(String departmentName, String departmentCode, String location, Boolean active) {
        this.departmentName = departmentName;
        this.departmentCode = departmentCode;
        this.location = location;
        this.active = active != null ? active : Boolean.TRUE;
    }

    public Long getDepartmentId() {
        return departmentId;
    }

    public void setDepartmentId(Long departmentId) {
        this.departmentId = departmentId;
    }

    public String getDepartmentName() {
        return departmentName;
    }

    public void setDepartmentName(String departmentName) {
        this.departmentName = departmentName;
    }

    public String getDepartmentCode() {
        return departmentCode;
    }

    public void setDepartmentCode(String departmentCode) {
        this.departmentCode = departmentCode;
    }

    public String getLocation() {
        return location;
    }

    public void setLocation(String location) {
        this.location = location;
    }

    public Boolean getActive() {
        return active;
    }

    public void setActive(Boolean active) {
        this.active = active;
    }
}

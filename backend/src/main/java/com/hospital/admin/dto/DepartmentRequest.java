package com.hospital.admin.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public class DepartmentRequest {

    @NotBlank(message = "Department name is required.")
    @Size(min = 2, max = 100, message = "Department name must be between 2 and 100 characters.")
    private String departmentName;

    @NotBlank(message = "Department code is required.")
    @Size(min = 2, max = 20, message = "Department code must be between 2 and 20 characters.")
    @Pattern(regexp = "^[A-Za-z0-9_-]+$", message = "Department code may only contain letters, digits, hyphens, and underscores.")
    private String departmentCode;

    @NotBlank(message = "Location is required.")
    @Size(min = 2, max = 120, message = "Location must be between 2 and 120 characters.")
    private String location;

    private Boolean active = Boolean.TRUE;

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

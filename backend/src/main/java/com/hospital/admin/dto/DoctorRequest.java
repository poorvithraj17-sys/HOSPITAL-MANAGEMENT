package com.hospital.admin.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public class DoctorRequest {

    @NotBlank(message = "Doctor code is required.")
    @Size(min = 2, max = 20, message = "Doctor code must be between 2 and 20 characters.")
    @Pattern(regexp = "^[A-Za-z0-9_-]+$", message = "Doctor code may only contain letters, digits, hyphens, and underscores.")
    private String doctorCode;

    @NotBlank(message = "Full name is required.")
    @Size(min = 2, max = 120, message = "Full name must be between 2 and 120 characters.")
    private String fullName;

    @NotBlank(message = "Qualification is required.")
    @Size(min = 2, max = 120, message = "Qualification must be between 2 and 120 characters.")
    private String qualification;

    @NotBlank(message = "Phone number is required.")
    @Pattern(regexp = "^[0-9+() -]{7,20}$", message = "Phone number must be 7 to 20 valid characters.")
    private String phone;

    @NotBlank(message = "Email is required.")
    @Email(message = "Email must be a valid email address.")
    @Size(max = 120, message = "Email cannot exceed 120 characters.")
    private String email;

    @NotNull(message = "Department ID is required.")
    private Long departmentId;

    private Boolean active = Boolean.TRUE;

    public String getDoctorCode() {
        return doctorCode;
    }

    public void setDoctorCode(String doctorCode) {
        this.doctorCode = doctorCode;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getQualification() {
        return qualification;
    }

    public void setQualification(String qualification) {
        this.qualification = qualification;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public Long getDepartmentId() {
        return departmentId;
    }

    public void setDepartmentId(Long departmentId) {
        this.departmentId = departmentId;
    }

    public Boolean getActive() {
        return active;
    }

    public void setActive(Boolean active) {
        this.active = active;
    }
}

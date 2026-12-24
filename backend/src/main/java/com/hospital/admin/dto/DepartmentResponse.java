package com.hospital.admin.dto;

public class DepartmentResponse {
    private Long departmentId;
    private String departmentName;
    private String departmentCode;
    private String location;
    private Boolean active;
    private long doctorCount;

    public DepartmentResponse() {
    }

    public DepartmentResponse(Long departmentId, String departmentName, String departmentCode, String location, Boolean active, long doctorCount) {
        this.departmentId = departmentId;
        this.departmentName = departmentName;
        this.departmentCode = departmentCode;
        this.location = location;
        this.active = active;
        this.doctorCount = doctorCount;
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

    public long getDoctorCount() {
        return doctorCount;
    }

    public void setDoctorCount(long doctorCount) {
        this.doctorCount = doctorCount;
    }
}

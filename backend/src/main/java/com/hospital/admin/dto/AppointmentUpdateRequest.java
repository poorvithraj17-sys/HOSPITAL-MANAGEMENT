package com.hospital.admin.dto;

import com.hospital.admin.model.AppointmentStatus;
import jakarta.validation.constraints.Size;

public class AppointmentUpdateRequest {

    private Long doctorId;

    private Long slotId;

    @Size(min = 3, max = 255, message = "Reason for visit must be between 3 and 255 characters.")
    private String reasonForVisit;

    private AppointmentStatus status;

    public Long getDoctorId() {
        return doctorId;
    }

    public void setDoctorId(Long doctorId) {
        this.doctorId = doctorId;
    }

    public Long getSlotId() {
        return slotId;
    }

    public void setSlotId(Long slotId) {
        this.slotId = slotId;
    }

    public String getReasonForVisit() {
        return reasonForVisit;
    }

    public void setReasonForVisit(String reasonForVisit) {
        this.reasonForVisit = reasonForVisit;
    }

    public AppointmentStatus getStatus() {
        return status;
    }

    public void setStatus(AppointmentStatus status) {
        this.status = status;
    }
}

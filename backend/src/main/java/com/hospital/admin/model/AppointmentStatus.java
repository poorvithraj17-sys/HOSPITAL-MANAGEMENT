package com.hospital.admin.model;

/**
 * Lifecycle status of an outpatient administrative appointment.
 */
public enum AppointmentStatus {
    SCHEDULED,
    RESCHEDULED,
    COMPLETED,
    CANCELLED;

    public boolean isActiveBooking() {
        return this == SCHEDULED || this == RESCHEDULED;
    }
}
